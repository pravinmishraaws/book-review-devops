-- Safe to run more than once. The Lab 20 Helm migration hook applies the same SQL.
CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  name           TEXT NOT NULL,
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS books (
  id      SERIAL PRIMARY KEY,
  title   TEXT NOT NULL UNIQUE,
  author  TEXT NOT NULL,
  rating  REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER     NOT NULL REFERENCES users (id),
  book_id     INTEGER     NOT NULL REFERENCES books (id),
  username    TEXT        NOT NULL,
  rating      INTEGER     NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT        NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Sample data. Log in as john@example.com with password123.
INSERT INTO users (name, email, password_hash) VALUES
  ('John Doe', 'john@example.com', '$2b$10$0O3cM06CzdrtUcqtFmwXXep2yibXxSbhkILBRUgEqTuBSuSMigJl.')
ON CONFLICT DO NOTHING;

INSERT INTO books (title, author, rating) VALUES
  ('The Pragmatic Programmer', 'Andrew Hunt', 4.8),
  ('Clean Code', 'Robert C. Martin', 4.7),
  ('JavaScript: The Good Parts', 'Douglas Crockford', 4.5)
ON CONFLICT DO NOTHING;

INSERT INTO reviews (user_id, book_id, username, rating, comment)
SELECT 1, b.id, 'John Doe', s.rating, s.comment
FROM (VALUES
  ('The Pragmatic Programmer', 5, 'Fantastic book!'),
  ('Clean Code', 4, 'Very insightful.')
) AS s (title, rating, comment)
JOIN books b ON b.title = s.title
WHERE NOT EXISTS (SELECT 1 FROM reviews);
