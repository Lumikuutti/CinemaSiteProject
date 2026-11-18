import * as Movie from '../models/movie-model.js';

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
    if (!movie) return res.status(404).json({ error: 'Movie not found'});
    res.json(movie);
}

export async function removeMovie(req, res) {
    const ok = await Movie.deleteMovie(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Movie not found' });
    res.status(204).end();
}

export async function addMovie(req, res)  {
    const error = validate(req.body);
    if (error) return res.status(400).json({error})
        const id = await Movie.createMovie(req.body);
    res.status(201).json({ movie_id: id });
}

export async function editMovie(req, res) {
    const existing = await Movie.getMovieById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Movie not found' });

    const data = { ...existing, ...req.body };

    if (data.movie_desc === '') data.movie_desc = null;
    if (data.movie_age_rating === '') data.movie_age_rating = null;

    const error = validate(data);
    if (error) return res.status(400).json({ error });

    await Movie.updateMovie(req.params.id, data);
    res.status(204).end();
}