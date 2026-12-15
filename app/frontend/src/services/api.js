// Relative URLs: the route handler in app/api/[...path] forwards them to the backend.
async function call(path, options) {
  const response = await fetch(`/api${path}`, options);
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || "Something went wrong");
  return body;
}

const post = (path, data, headers) =>
  call(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(data),
  });

export const registerUser = (user) => post("/users/register", user);
export const loginUser = (credentials) => post("/users/login", credentials);
export const fetchBooks = () => call("/books");
export const fetchBookDetails = (id) => call(`/books/${id}`);
export const fetchReviews = (bookId) => call(`/reviews/${bookId}`);
export const submitReview = (review, token) =>
  post("/reviews", review, { Authorization: `Bearer ${token}` });
