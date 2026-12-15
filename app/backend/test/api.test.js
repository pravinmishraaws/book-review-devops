const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const createApp = require("../src/app");
const createMemoryStore = require("../src/store/memory");

let base, server;

before(async () => {
  const app = createApp({ store: createMemoryStore(), jwtSecret: "test" });
  await new Promise((resolve) => (server = app.listen(0, resolve)));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

const post = (path, body, headers = {}) =>
  fetch(base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

test("health", async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, "ok");
});

test("books: list, one, not found", async () => {
  assert.equal((await (await fetch(`${base}/api/books`)).json()).length, 3);
  assert.equal((await (await fetch(`${base}/api/books/2`)).json()).title, "Clean Code");
  assert.equal((await fetch(`${base}/api/books/99`)).status, 404);
  assert.equal((await fetch(`${base}/api/books/abc`)).status, 404);
});

test("a logged-in user can post a review, and anyone can read it", async () => {
  const review = { bookId: "1", rating: "4", comment: "Read it twice." };
  assert.equal((await post("/api/reviews", review)).status, 401);

  const login = await post("/api/users/login", { email: "john@example.com", password: "password123" });
  assert.equal(login.status, 200);
  const auth = { Authorization: `Bearer ${(await login.json()).token}` };

  assert.equal((await post("/api/reviews", { ...review, rating: 6 }, auth)).status, 400);
  assert.equal((await post("/api/reviews", review, auth)).status, 201);

  const forBook = await (await fetch(`${base}/api/reviews/1`)).json();
  assert.equal(forBook[0].comment, "Read it twice.");
  const found = await (await fetch(`${base}/api/reviews?search=TWICE`)).json();
  assert.equal(found.length, 1);
});

test("register, then log in", async () => {
  const user = { name: "Asha", email: "asha@example.com", password: "secret-1" };
  assert.equal((await post("/api/users/register", user)).status, 201);
  assert.equal((await post("/api/users/register", user)).status, 409);
  assert.equal((await post("/api/users/login", user)).status, 200);
  assert.equal((await post("/api/users/login", { ...user, password: "no" })).status, 401);
});

test("bad JSON is a 400, not a 500", async () => {
  const res = await fetch(`${base}/api/users/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{",
  });
  assert.equal(res.status, 400);
});

test("metrics use the route pattern as the handler label", async () => {
  await fetch(`${base}/api/books/1`);
  const body = await (await fetch(`${base}/metrics`)).text();
  assert.match(body, /http_requests_total\{method="GET",handler="\/api\/books\/:id",status="200"\}/);
  assert.match(body, /http_request_duration_seconds_bucket\{le="0\.5"/);
  assert.doesNotMatch(body, /handler="\/health"/);
});
