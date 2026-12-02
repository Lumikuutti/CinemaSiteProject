USE cinemasite;

DELETE FROM Showing_Screens;

INSERT INTO
    Showing_Screens (
        showing_screen_id,
        venue_id,
        name,
        seats_max
    )
VALUES (1, 1, '1', 120),
    (2, 1, '2', 80),
    (3, 1, '3', 50),
    (4, 2, '1', 150),
    (5, 2, '2', 90),
    (6, 3, '1', 200),
    (7, 3, '2', 100);