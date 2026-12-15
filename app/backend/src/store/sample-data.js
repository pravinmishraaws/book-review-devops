// The same rows as db/schema.sql. The password for john@example.com is password123.
module.exports = {
  users: [{ name: "John Doe", email: "john@example.com", password_hash: "$2b$10$0O3cM06CzdrtUcqtFmwXXep2yibXxSbhkILBRUgEqTuBSuSMigJl." }],
  books: [
    { title: "The Pragmatic Programmer", author: "Andrew Hunt", rating: 4.8 },
    { title: "Clean Code", author: "Robert C. Martin", rating: 4.7 },
    { title: "JavaScript: The Good Parts", author: "Douglas Crockford", rating: 4.5 },
  ],
  reviews: [
    { userId: 1, bookId: 1, username: "John Doe", rating: 5, comment: "Fantastic book!" },
    { userId: 1, bookId: 2, username: "John Doe", rating: 4, comment: "Very insightful." },
  ],
};
