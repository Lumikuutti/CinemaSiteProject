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