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
        'Salomonkatu 15',
        '00100',
        'Tennispalatsi'
    ),
    (
        2,
        'Espoo',
        'Piispansilta 11',
        '02230',
        'Omena'
    ),
    (
        3,
        'Vantaa',
        'Vantaanportinkatu 3',
        '01510',
        'Flamingo'
    );