// Used when DB_HOST is not set. Data lives in this process only: every pod has
// its own copy, and it is gone when the pod restarts.
const sample = require("./sample-data");

module.exports = function createMemoryStore() {
  const withIds = (rows) => rows.map((row, i) => ({ id: i + 1, ...row }));
  const users = withIds(sample.users);
  const books = withIds(sample.books);
  const reviews = withIds(sample.reviews).map((r) => ({ ...r, createdAt: new Date() }));
  const newestFirst = (rows) => [...rows].sort((a, b) => b.id - a.id);

  return {
    name: "memory",
    async findUserByEmail(email) {
      return users.find((u) => u.email === email);
    },
    async findUserById(id) {
      return users.find((u) => u.id === id);
    },
    async createUser({ name, email, passwordHash }) {
      const user = { id: users.length + 1, name, email, password_hash: passwordHash };
      users.push(user);
      return user;
    },
    async listBooks() {
      return books;
    },
    async findBook(id) {
      return books.find((b) => b.id === id);
    },
    async listReviews({ bookId, search } = {}) {
      const needle = search?.toLowerCase();
      return newestFirst(reviews)
        .filter((r) => bookId === undefined || r.bookId === bookId)
        .filter((r) => !needle || r.comment.toLowerCase().includes(needle))
        .slice(0, 100);
    },
    async createReview(review) {
      const row = { id: reviews.length + 1, ...review, createdAt: new Date() };
      reviews.push(row);
      return row;
    },
  };
};
