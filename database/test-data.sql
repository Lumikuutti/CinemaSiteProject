-- Adding mock data into database for testing purposes

-- Insert Users
INSERT INTO Users (username, password, email, user_role)
  VALUES ("gsnoday0", "zU3~RqHi", "afransemai0@about.me", "admin"),
         ("lccomini1", "aP7!yzP9", "dbiesty1@quantcast.com", "user"),
         ("lfawlo2", "lH0{03rI", "jcastiblanco2@bloglines.com", "user");

-- Insert Movies
INSERT INTO Movies (movie_name, movie_length, movie_desc, movie_age_rating, movie_director, movie_poster, movie_genres) 
  VALUES ("Southern black-backed gull", 13, "1LAQjQWbcQFr4GbTjc7H3bz61yei8iNNyh", 18, "Owl, white-browed", null, "Documentary"),
         ("Stork, marabou", 4, "19VxtDVuRSDaofShG3JWhUrB7i64C5LMKN", 12, "Wapiti, elk", null, "Action|Crime|Thriller"),
         ("Galapagos dove", 14, "1A9Rr7nL467AnG4qGMc6fKEvJSxrianUYD", 16, "Ringtail", null, "Drama");

-- Insert Venues
INSERT INTO Venues (city, address, area_code, name) 
  VALUES ("Xufeng", "626 COMMERCE DRIVE", 234, "Cebus nigrivittatus"),
         ("Ballymahon", "325 MAXEY DR", 534, "Marmota caligata"),
         ("Kotlyarevskaya", "117 SOUTH MAIN STREET", 536, "Cygnus buccinator");

-- Insert Showing_Screens
INSERT INTO Showing_Screens (venue_id, name, seats_max) 
  VALUES (1, "Procyon cancrivorus", 88),
         (2, "Anthropoides paradisea", 37),
         (3, "Passer domesticus", 17);

-- Insert Showings
INSERT INTO Showings (showing_screen_id, showing_date, showing_max_tickets, movie_id, movie_ticket_price) 
  VALUES (2, "2026-09-24 23:55:00", 37, 3, 35),
         (1, "2026-06-24 12:34:00", 88, 2, 10),
         (3, "2026-06-25 12:56:00", 17, 1, 5);

-- Insert Orders
INSERT INTO Orders (user_id, showings_id, movie_id) 
  VALUES (3, 3, 1),
         (2, 2, 2),
         (1, 1, 3);