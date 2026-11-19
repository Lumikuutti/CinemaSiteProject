import pool from '../utils/database.js';

export async function getAllMovies() {
  const [rows] = await pool.query('SELECT * FROM Movies ORDER BY movie_name');
  return rows;
}

export async function getMovieById(id) {
    const [rows] = await pool.query('SELECT * FROM Movies WHERE movie_id = ?', [id]);
    return rows[0] ?? null;
}

export async function createMovie(m) {
  const [result] = await pool.query(
    `INSERT INTO Movies
      (movie_name, movie_length, movie_desc, movie_age_rating, movie_director, movie_poster, movie_genres)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [m.movie_name, m.movie_length, m.movie_desc ?? null, m.movie_age_rating ?? null,
     m.movie_director, m.movie_poster, m.movie_genres]
  );
  return result.insertId;
}

export async function updateMovie(id, m) {
    const [result] = await pool.query(
        'UPDATE Movies SET movie_name = ?, movie_length = ?, movie_desc = ?, movie_age_rating = ?, movie_director = ?, movie_poster = ?, movie_genres = ? WHERE movie_id = ?',
        [m.movie_name, m.movie_length, m.movie_desc ?? null, m.movie_age_rating ?? null,
         m.movie_director, m.movie_poster, m.movie_genres, id]
    );
    return result.affectedRows > 0;
}

export async function deleteMovie(id) {
    const [result] = await pool.query('DELETE FROM Movies WHERE movie_id = ?', [id]);
    return result.affectedRows > 0;
}