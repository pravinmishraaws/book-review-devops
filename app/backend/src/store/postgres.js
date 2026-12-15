// Used when DB_HOST is set. The app never creates tables: that is the job of
// the migration (db/schema.sql locally, the Helm pre-upgrade hook on Kubernetes).
const { Pool } = require("pg");
const logger = require("../logger");

const REVIEW = `id, user_id AS "userId", book_id AS "bookId", username, rating, comment, created_at AS "createdAt"`;

module.exports = function createPostgresStore() {
  const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    connectionTimeoutMillis: 3000,
  });
  // A dropped idle connection must not crash the process; the next query reconnects.
  pool.on("error", (error) => logger.error("database connection lost", { error: error.message }));

  const rows = async (sql, params) => (await pool.query(sql, params)).rows;
  const first = async (sql, params) => (await rows(sql, params))[0];

  return {
    name: "postgres",
    findUserByEmail: (email) => first("SELECT * FROM users WHERE email = $1", [email]),
    findUserById: (id) => first("SELECT * FROM users WHERE id = $1", [id]),
    createUser: ({ name, email, passwordHash }) =>
      first("INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING *", [
        name,
        email,
        passwordHash,
      ]),
    listBooks: () => rows("SELECT id, title, author, rating FROM books ORDER BY id"),
    findBook: (id) => first("SELECT id, title, author, rating FROM books WHERE id = $1", [id]),
    listReviews: ({ bookId, search } = {}) =>
      rows(
        `SELECT ${REVIEW} FROM reviews
         WHERE ($1::int IS NULL OR book_id = $1)
           AND ($2::text IS NULL OR comment ILIKE '%' || $2 || '%')
         ORDER BY id DESC LIMIT 100`,
        [bookId ?? null, search || null]
      ),
    createReview: ({ userId, bookId, username, rating, comment }) =>
      first(
        `INSERT INTO reviews (user_id, book_id, username, rating, comment)
         VALUES ($1, $2, $3, $4, $5) RETURNING ${REVIEW}`,
        [userId, bookId, username, rating, comment]
      ),
    close: () => pool.end(),
  };
};
