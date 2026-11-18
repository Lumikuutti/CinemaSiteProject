CREATE USER IF NOT EXISTS 'cinemasiteuser' @'localhost' IDENTIFIED BY 'mypassword';

GRANT ALL PRIVILEGES ON `cinemasite`.* TO 'cinemasiteuser' @'localhost';

FLUSH PRIVILEGES;

-- replace 'mypassword' with your own password when you run this script
-- not created yet, but will likely be used by the application later