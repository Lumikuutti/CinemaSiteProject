import fs from 'fs/promises';
import path from 'path';
import * as Movie from '../models/movie-model.js';
import { UPLOAD_DIR } from '../middlewares/upload.js';

async function removePosterFile(posterPath) {
  if (!posterPath || !posterPath.startsWith('/uploads/')) return;
  await fs.unlink(path.join(UPLOAD_DIR, path.basename(posterPath))).catch(() => {});
}

const REQUIRED = ['movie_name', 'movie_length', 'movie_director', 'movie_poster', 'movie_genres'];

function validate(body) {
  const missing = REQUIRED.filter((f) => body[f] === undefined || body[f] === '');
  return missing.length ? `Missing fields: ${missing.join(', ')}` : null;
}

export async function getMovies(req, res) {
  res.json(await Movie.getAllMovies());
}

export async function getMovie(req, res) {
  const movie = await Movie.getMovieById(req.params.id);
  if (!movie) return res.status(404).json({ error: 'Movie not found' });
  res.json(movie);
}

export async function removeMovie(req, res) {
  try {
    const existing = await Movie.getMovieById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Movie not found' });

    const ok = await Movie.deleteMovie(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Movie not found' });

    await removePosterFile(existing.movie_poster);
    res.status(204).end();
  } catch (err) {
    // Showings reference the movie, so the foreign key blocks the delete
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        code: 'MOVIE_HAS_SHOWINGS',
        error: 'Cannot delete a movie that already has showings',
      });
    }
    res.status(500).json({ error: 'Database error' });
  }
}

export async function addMovie(req, res) {
  const data = { ...req.body };
  if (req.file) data.movie_poster = `/uploads/${req.file.filename}`;
  if (data.movie_desc === '') data.movie_desc = null;
  if (data.movie_age_rating === '') data.movie_age_rating = null;

  const error = validate(data);
  if (error) {
    await removePosterFile(data.movie_poster);
    return res.status(400).json({ error });
  }

  const id = await Movie.createMovie(data);
  res.status(201).json({ movie_id: id });
}

export async function editMovie(req, res) {
  const existing = await Movie.getMovieById(req.params.id);
  if (!existing) {
    if (req.file) await removePosterFile(`/uploads/${req.file.filename}`);
    return res.status(404).json({ error: 'Movie not found' });
  }

  const data = { ...existing, ...req.body };
  if (req.file) data.movie_poster = `/uploads/${req.file.filename}`;
  if (data.movie_desc === '') data.movie_desc = null;
  if (data.movie_age_rating === '') data.movie_age_rating = null;

  const error = validate(data);
  if (error) {
    if (req.file) await removePosterFile(data.movie_poster);
    return res.status(400).json({ error });
  }

  await Movie.updateMovie(req.params.id, data);
  if (req.file) await removePosterFile(existing.movie_poster);
  res.status(204).end();
}