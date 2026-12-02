-- Reset whole database (as root user)
DROP DATABASE IF EXISTS cinemasite;

CREATE DATABASE cinemasite;

USE cinemasite;

-- Create database structure
CREATE TABLE Users (
    user_id INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    user_role VARCHAR(255) NOT NULL,
    user_avatar VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE Movies (
    movie_id INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    movie_name VARCHAR(255) NOT NULL,
    movie_length INT NOT NULL,
    movie_desc TEXT,
    movie_age_rating INT,
    movie_director VARCHAR(255) NOT NULL,
    movie_poster VARCHAR(255) NOT NULL,
    movie_genres VARCHAR(255) NOT NULL
);

CREATE TABLE Venues (
    venue_id INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    city VARCHAR(255) NOT NULL,
    address VARCHAR(255) NOT NULL UNIQUE,
    area_code VARCHAR(10) NOT NULL,
    name VARCHAR(255) NOT NULL
);

CREATE TABLE Showing_Screens (
    showing_screen_id INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    venue_id INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    seats_max INT NOT NULL,
    FOREIGN KEY (venue_id) REFERENCES Venues (venue_id) ON DELETE CASCADE
);

CREATE TABLE Showings (
    showings_id INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    showing_screen_id INT NOT NULL,
    showing_date DATETIME NOT NULL,
    showing_max_tickets INT NOT NULL,
    showing_available_tickets INT,
    movie_id INT NOT NULL,
    movie_ticket_price INT NOT NULL,
    FOREIGN KEY (showing_screen_id) REFERENCES Showing_Screens (showing_screen_id) ON DELETE CASCADE,
    FOREIGN KEY (movie_id) REFERENCES Movies (movie_id) ON DELETE CASCADE
);

CREATE TABLE Orders (
    order_id INT NOT NULL PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    showings_id INT NOT NULL,
    movie_id INT NOT NULL,
    order_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (showings_id) REFERENCES Showings (showings_id),
    FOREIGN KEY (movie_id) REFERENCES Movies (movie_id),
    FOREIGN KEY (user_id) REFERENCES Users (user_id)
);

-- Tällä skriptillä luodaan tietokannan rakenne aina vanhan päälle.
-- Testidata toisessa tiedostossa.

-- Scriptin käyttö, mysql komentorivillä: source <tiedostpolku>
-- tiedostopolun saa (copy path - toiminolla tai raaha scripti tiedostoselaimesta komentoriville.

-- Olemassaolevan kannan export (käyttöjärjestelmän, ei mysql client) komentorivillä:
-- mysqldump -u root -pMunsalakala cinemasite > kohdetiedosto.sql