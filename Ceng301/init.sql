
-- 1. Her şeyi sıfırla
DROP TABLE IF EXISTS rents CASCADE;
DROP TABLE IF EXISTS books CASCADE;
DROP TABLE IF EXISTS authors CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS roles CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP PROCEDURE IF EXISTS rent_book;

-- 2. TABLOLARI OLUŞTUR
CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE authors (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL
);

CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL
);

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    role_id INTEGER NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    hashed_password VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    address TEXT,
    phone_num VARCHAR(20),
    create_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_deleted BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (role_id) REFERENCES roles(id)
);

CREATE TABLE books (
    id SERIAL PRIMARY KEY,
    author_id INTEGER REFERENCES authors(id),
    categorie_id INTEGER REFERENCES categories(id),
    name VARCHAR(255) NOT NULL,
    stock INTEGER DEFAULT 0,
    available_count INTEGER DEFAULT 0,
    page_num INTEGER NOT NULL,
    release_date INTEGER NOT NULL, -- Verilerde yıl eksikti, aşağıda ekledim.
    description TEXT,
    image_url VARCHAR(500),
    total_rental_count INTEGER DEFAULT 0,
    create_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_deleted BOOLEAN DEFAULT FALSE,
    delete_date TIMESTAMP
);

CREATE TABLE rents (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    book_id INTEGER REFERENCES books(id),
    rent_start TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    due_date TIMESTAMP NOT NULL,
    return_date TIMESTAMP,
    is_returned BOOLEAN DEFAULT FALSE
);

-- 3. VERİLERİ YÜKLE 

-- A) Roller
INSERT INTO roles (id, name) VALUES (1, 'admin'), (2, 'user');

-- B) Admin Kullanıcısı
INSERT INTO users (role_id, email, hashed_password, name, address, phone_num) 
VALUES (1, 'igulce@gmail.com', '$2b$12$ynLHmpyo3tJPGcvk1RCJVOQlXKOvuB2h2VCl65oAVnjc7DS37a3M.', 'Library Admin', 'şeker', '555-0000');
-- C) Kategoriler 
INSERT INTO categories (id, name) VALUES 
(1, 'Science Fiction'), 
(2, 'Dystopia'), 
(3, 'Fantasy'), 
(4, 'Classic'), 
(5, 'Horror'), 
(6, 'Mystery'), 
(7, 'Thriller'), 
(8, 'Romance'), 
(9, 'History'), 
(10, 'Biography'), 
(11, 'Adventure'), 
(12, 'Fiction'), 
(13, 'Poetry');


INSERT INTO authors (id, name) VALUES 
(1, 'Frank Herbert'), (2, 'William Gibson'), (3, 'Orson Scott Card'), (4, 'Andy Weir'), (5, 'Isaac Asimov'),
(6, 'George Orwell'), (7, 'Aldous Huxley'), (8, 'Ray Bradbury'), (9, 'Margaret Atwood'),
(10, 'J.K. Rowling'), (11, 'J.R.R. Tolkien'), (12, 'Patrick Rothfuss'), (13, 'George R.R. Martin'),
(14, 'Jane Austen'), (15, 'F. Scott Fitzgerald'), (16, 'Herman Melville'), (17, 'Harper Lee'), (18, 'Mary Shelley'),
(19, 'Stephen King'), (20, 'Bram Stoker'),
(21, 'Stieg Larsson'), (22, 'Gillian Flynn'), (23, 'Dan Brown'), (24, 'Arthur Conan Doyle'), (25, 'Agatha Christie'),
(26, 'Nicholas Sparks'), (27, 'Jojo Moyes'), (28, 'Diana Gabaldon'),
(29, 'Yuval Noah Harari'), (30, 'Walter Isaacson'), (31, 'Tara Westover'), (32, 'Jared Diamond'),
(33, 'Yann Martel'), (34, 'Jon Krakauer'), (35, 'Robert Louis Stevenson'),
(36, 'J.D. Salinger'), (37, 'Paulo Coelho'), (38, 'Rupi Kaur'), (39, 'Homer'), (40, 'Toni Morrison');


-- E) KİTAPLAR 
INSERT INTO books (name, author_id, categorie_id, description, page_num, release_date, stock, available_count, image_url) VALUES
-- Sci-Fi
('Dune', 1, 1, 'Set on the desert planet Arrakis, Dune is the story of the boy Paul Atreides...', 412, 1965, 15, 15, 'https://covers.openlibrary.org/b/id/12695574-L.jpg'),
('Neuromancer', 2, 1, 'The matrix has its roots in primitive arcade games... A classic cyberpunk novel.', 271, 1984, 8, 8, 'https://covers.openlibrary.org/b/id/8389366-L.jpg'),
('Enders Game', 3, 1, 'Young Ender Wiggin is recruited by the International Fleet to lead the fight.', 324, 1985, 12, 12, 'https://covers.openlibrary.org/b/id/12023773-L.jpg'),
('The Martian', 4, 1, 'Six days ago, astronaut Mark Watney became one of the first people to walk on Mars.', 369, 2011, 20, 20, 'https://covers.openlibrary.org/b/id/12698965-L.jpg'),
('Foundation', 5, 1, 'For twelve thousand years the Galactic Empire has ruled supreme. Now it is dying.', 255, 1951, 10, 10, 'https://covers.openlibrary.org/b/id/10576307-L.jpg'),

-- Dystopia
('1984', 6, 2, 'Among the seminal texts of the 20th century, Nineteen Eighty-Four is a rare work.', 328, 1949, 30, 30, 'https://covers.openlibrary.org/b/id/7222246-L.jpg'),
('Brave New World', 7, 2, 'A searching vision of an unequal, technologically-advanced future.', 268, 1932, 14, 14, 'https://covers.openlibrary.org/b/id/12625299-L.jpg'),
('Fahrenheit 451', 8, 2, 'Guy Montag is a fireman. His job is to destroy the most illegal of commodities.', 158, 1953, 18, 18, 'https://covers.openlibrary.org/b/id/12555624-L.jpg'),
('The Handmaids Tale', 9, 2, 'In the world of the near future, who will control womens bodies?', 311, 1985, 9, 9, 'https://covers.openlibrary.org/b/id/10531472-L.jpg'),

-- Fantasy
('Harry Potter and the Sorcerers Stone', 10, 3, 'Harry Potter has never even heard of Hogwarts when the letters start dropping.', 309, 1997, 50, 50, 'https://covers.openlibrary.org/b/id/10522165-L.jpg'),
('The Hobbit', 11, 3, 'Bilbo Baggins is a hobbit who enjoys a comfortable, unambitious life.', 310, 1937, 25, 25, 'https://covers.openlibrary.org/b/id/8406786-L.jpg'),
('The Name of the Wind', 12, 3, 'I have stolen princesses back from sleeping barrow kings.', 662, 2007, 7, 7, 'https://covers.openlibrary.org/b/id/8259443-L.jpg'),
('A Game of Thrones', 13, 3, 'Summers span decades. Winter can last a lifetime.', 835, 1996, 12, 12, 'https://covers.openlibrary.org/b/id/8575775-L.jpg'),

-- Classic
('Pride and Prejudice', 14, 4, 'Since its immediate success in 1813, Pride and Prejudice has remained popular.', 279, 1813, 16, 16, 'https://covers.openlibrary.org/b/id/8231856-L.jpg'),
('The Great Gatsby', 15, 4, 'The story of the fabulously wealthy Jay Gatsby and his new love.', 180, 1925, 22, 22, 'https://covers.openlibrary.org/b/id/8432062-L.jpg'),
('Moby Dick', 16, 4, 'The quest of Captain Ahab for the white whale Moby Dick.', 585, 1851, 5, 5, 'https://covers.openlibrary.org/b/id/7222262-L.jpg'),
('To Kill a Mockingbird', 17, 4, 'The unforgettable novel of a childhood in a sleepy Southern town.', 281, 1960, 30, 30, 'https://covers.openlibrary.org/b/id/8225266-L.jpg'),
('Frankenstein', 18, 4, 'Mary Shelleys seminal novel of the scientist whose creation becomes a monster.', 280, 1818, 11, 11, 'https://covers.openlibrary.org/b/id/12450516-L.jpg'),

-- Horror
('It', 19, 5, 'Welcome to Derry, Maine. It is a small city, a place as hauntingly familiar.', 1138, 1986, 6, 6, 'https://covers.openlibrary.org/b/id/12547191-L.jpg'),
('Dracula', 20, 5, 'The classic vampire story where Count Dracula attempts to move from Transylvania.', 488, 1897, 9, 9, 'https://covers.openlibrary.org/b/id/10603468-L.jpg'),
('The Shining', 19, 5, 'Jack Torrances new job at the Overlook Hotel is the perfect chance.', 447, 1977, 8, 8, 'https://covers.openlibrary.org/b/id/12538965-L.jpg'),

-- Mystery & Thriller
('The Girl with the Dragon Tattoo', 21, 6, 'Harriet Vanger disappeared over forty years ago.', 465, 2005, 14, 14, 'https://covers.openlibrary.org/b/id/12531853-L.jpg'),
('Gone Girl', 22, 7, 'On her fifth wedding anniversary, Nick Dunnes wife Amy disappears.', 422, 2012, 18, 18, 'https://covers.openlibrary.org/b/id/8259441-L.jpg'),
('The Da Vinci Code', 23, 7, 'Harvard symbologist Robert Langdon receives an urgent late-night phone call.', 489, 2003, 25, 25, 'https://covers.openlibrary.org/b/id/7880775-L.jpg'),
('Sherlock Holmes: The Hound of the Baskervilles', 24, 6, 'Sir Charles Baskerville is dead. Near his body is the footprint of an enormous hound.', 256, 1902, 13, 13, 'https://covers.openlibrary.org/b/id/12478336-L.jpg'),
('And Then There Were None', 25, 6, 'Ten strangers are invited to a small island. One by one, they start to die.', 264, 1939, 20, 20, 'https://covers.openlibrary.org/b/id/12695577-L.jpg'),

-- Romance
('The Notebook', 26, 8, 'Set amid the austere beauty of the North Carolina coast.', 214, 1996, 15, 15, 'https://covers.openlibrary.org/b/id/8259648-L.jpg'),
('Me Before You', 27, 8, 'Louisa Clark is an ordinary girl living an exceedingly ordinary life.', 369, 2012, 12, 12, 'https://covers.openlibrary.org/b/id/10582234-L.jpg'),
('Outlander', 28, 8, 'Claire Randall is leading a double life. She has a husband in one century...', 640, 1991, 8, 8, 'https://covers.openlibrary.org/b/id/8259473-L.jpg'),

-- History & Biography
('Sapiens: A Brief History of Humankind', 29, 9, '100,000 years ago, at least six human species inhabited the earth.', 443, 2011, 40, 40, 'https://covers.openlibrary.org/b/id/8376246-L.jpg'),
('Steve Jobs', 30, 10, 'Based on more than forty interviews with Jobs conducted over two years.', 656, 2011, 15, 15, 'https://covers.openlibrary.org/b/id/10515124-L.jpg'),
('Educated', 31, 10, 'Tara Westover was seventeen the first time she set foot in a classroom.', 334, 2018, 22, 22, 'https://covers.openlibrary.org/b/id/8323860-L.jpg'),
('Guns, Germs, and Steel', 32, 9, 'A trans-disciplinary non-fiction book that attempts to explain civilizations.', 480, 1997, 10, 10, 'https://covers.openlibrary.org/b/id/6429391-L.jpg'),

-- Adventure
('Life of Pi', 33, 11, 'The son of a zookeeper, Pi Patel has an encyclopedic knowledge.', 319, 2001, 17, 17, 'https://covers.openlibrary.org/b/id/12459955-L.jpg'),
('Into the Wild', 34, 11, 'In April 1992 a young man from a well-to-do family hitchhiked to Alaska.', 207, 1996, 14, 14, 'https://covers.openlibrary.org/b/id/8410972-L.jpg'),
('Treasure Island', 35, 11, 'The story of the buccaneers and buried gold.', 240, 1883, 12, 12, 'https://covers.openlibrary.org/b/id/10667055-L.jpg'),

-- Fiction & Poetry
('The Catcher in the Rye', 36, 12, 'The hero-narrator of The Catcher in the Rye is an ancient child.', 277, 1951, 25, 25, 'https://covers.openlibrary.org/b/id/10582236-L.jpg'),
('The Alchemist', 37, 12, 'Santiago is an Andalusian shepherd boy who dreams of travelling.', 163, 1988, 35, 35, 'https://covers.openlibrary.org/b/id/12695576-L.jpg'),
('Milk and Honey', 38, 13, 'The book is divided into four chapters, and each chapter serves a different purpose.', 204, 2014, 20, 20, 'https://covers.openlibrary.org/b/id/8255955-L.jpg'),
('The Odyssey', 39, 13, 'The epic poem is mainly about the Greek hero Odysseus.', 541, 1614, 8, 8, 'https://covers.openlibrary.org/b/id/12557116-L.jpg'),
('Beloved', 40, 12, 'Set after the American Civil War, it is the story of Sethe.', 324, 1987, 11, 11, 'https://covers.openlibrary.org/b/id/8376249-L.jpg');


-- 4. SAYAÇLARI GÜNCELLE 
SELECT setval('roles_id_seq', (SELECT MAX(id) FROM roles) + 1);
SELECT setval('authors_id_seq', (SELECT MAX(id) FROM authors) + 1);
SELECT setval('categories_id_seq', (SELECT MAX(id) FROM categories) + 1);
SELECT setval('books_id_seq', (SELECT MAX(id) FROM books) + 1);
SELECT setval('users_id_seq', (SELECT MAX(id) FROM users) + 1);
SELECT setval('rents_id_seq', COALESCE((SELECT MAX(id) FROM rents), 1));


-- 5. STORED PROCEDURE 
CREATE OR REPLACE PROCEDURE rent_book(
    p_user_id INTEGER, 
    p_book_id INTEGER, 
    p_due_date TIMESTAMP
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_available INTEGER;
BEGIN
    SELECT available_count INTO v_available FROM books WHERE id = p_book_id;
    
    IF v_available > 0 THEN
        INSERT INTO rents (user_id, book_id, due_date, is_returned)
        VALUES (p_user_id, p_book_id, p_due_date, FALSE);
        
        UPDATE books 
        SET available_count = available_count - 1, 
            total_rental_count = total_rental_count + 1 
        WHERE id = p_book_id;
    ELSE
        RAISE EXCEPTION 'Book is out of stock';
    END IF;
END;
$$;