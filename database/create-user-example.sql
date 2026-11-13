CREATE USER IF NOT EXISTS 'cinemasiteuser'@'localhost' IDENTIFIED BY 'mypassword';
GRANT ALL PRIVILEGES ON `cinemasite`.* TO 'cinemasiteuser'@'localhost';
FLUSH PRIVILEGES;