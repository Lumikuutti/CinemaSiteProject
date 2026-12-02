USE cinemasite;

DELETE FROM Venues;

INSERT INTO
    Venues (
        venue_id,
        city,
        address,
        area_code,
        name
    )
VALUES (
        1,
        'Helsinki',
        'Valokankaankatu 14',
        '00999',
        'Kino Revontuli'
    ),
    (
        2,
        'Espoo',
        'Hopeakuja 8B',
        '33999',
        'Elokuvateatteri Nebula'
    ),
    (
        3,
        'Vantaa',
        'Tähtipoluntie 3',
        '20999',
        'Bio Lumous'
    );