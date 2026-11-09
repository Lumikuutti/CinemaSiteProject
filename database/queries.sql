USE cinemasite;

-- Show the information of Movies (And sort them in alphabetical order?.)
SELECT Movies.movie_id, Movies.movie_name, Movies.movie_length, Movies.movie_desc, Movies.movie_age_rating, Movies.movie_director, Movies.movie_poster, Movies.movie_genres, Showings.showing_date, Showings.movie_ticket_price
FROM Showings
JOIN Movies ON Movies.movie_id = Showings.movie_id
ORDER BY Movies.movie_name DESC;

-- Give the length of the movies in minutes
SELECT Movies.movie_name, Movies.movie_length,
CASE 
    WHEN Movies.movie_length < 60 THEN 'Short Movie'
    WHEN Movies.movie_length <= 120 THEN 'Medium Movie'
    ELSE 'Long Movie'
    END AS length_category
FROM Movies
ORDER BY movie_length;

-- Give age_rating terms
SELECT Movies.movie_name, Movies.movie_age_rating,
CASE
    WHEN Movies.movie_age_rating <= 3 THEN 'All ages'
    WHEN Movies.movie_age_rating <= 7 THEN 'Childrens Movie'
    WHEN Movies.movie_age_rating <= 12 THEN 'Pre-Teen Movie'
    WHEN Movies.movie_age_rating <= 16 THEN 'Teen Movie'
    ELSE 'Adult Movie'
    END AS rating_name
FROM Movies
ORDER BY Movies.movie_age_rating, Movies.movie_name;

-- Search specific User
SELECT Users.user_id, Users.username, Users.email, Users.user_role, Users.created_at
FROM Users
WHERE Users.username LIKE '%gsnoday0%';

-- Sort Venues by city
SELECT Venues.city, Venues.name, Venues.address
FROM Venues
ORDER BY Venues.city, name;

-- Delete specific user's information
DELETE FROM Orders WHERE user_id = (SELECT user_id FROM Users WHERE username = 'gsnoday0');
DELETE FROM Users WHERE username = 'gsnoday0';
