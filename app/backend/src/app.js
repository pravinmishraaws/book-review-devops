const { randomUUID } = require("node:crypto");
const bcrypt = require("bcryptjs");
const express = require("express");
const jwt = require("jsonwebtoken");
const logger = require("./logger");
const metrics = require("./metrics");

const PROBES = new Set(["/health", "/metrics"]);

// The metric label is the route pattern, never the raw URL, so /api/books/1 and
// /api/books/2 share one time series.
function handlerOf(req) {
  if (!req.route) return "unmatched";
  return `${req.baseUrl}${req.route.path}`.replace(/(.)\/$/, "$1");
}

function positiveInt(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : undefined;
}

const text = (value) => (typeof value === "string" ? value.trim() : "");

module.exports = function createApp({ store, jwtSecret }) {
  const app = express();
  app.disable("x-powered-by");

  app.use((req, res, next) => {
    const start = process.hrtime.bigint();
    req.id = randomUUID();
    if (app.locals.draining) res.set("Connection", "close");
    res.on("finish", () => {
      const seconds = Number(process.hrtime.bigint() - start) / 1e9;
      const handler = handlerOf(req);
      if (PROBES.has(handler)) return;
      metrics.observe({ method: req.method, handler, status: res.statusCode }, seconds);
      logger[res.statusCode >= 500 ? "error" : "info"](res.locals.reason || "request completed", {
        method: req.method,
        handler,
        status: res.statusCode,
        req_id: req.id,
        duration_ms: Math.round(seconds * 1000),
      });
    });
    next();
  });
  app.use(express.json({ limit: "100kb" }));

  // Liveness and readiness. It reports on this process only: if it also checked the
  // database, one database restart would make Kubernetes restart every healthy pod.
  app.get("/health", (req, res) => res.json({ status: "ok", store: store.name }));

  app.get("/metrics", async (req, res) => {
    res.type(metrics.register.contentType).send(await metrics.register.metrics());
  });

  const requireLogin = (req, res, next) => {
    try {
      const token = (req.get("Authorization") || "").replace(/^Bearer /, "");
      req.userId = jwt.verify(token, jwtSecret, { algorithms: ["HS256"] }).userId;
    } catch {
      return res.status(401).json({ message: "Please log in first" });
    }
    next();
  };

  app.post("/api/users/register", async (req, res) => {
    const name = text(req.body?.name);
    const email = text(req.body?.email).toLowerCase();
    const password = req.body?.password;
    if (!name || !email || typeof password !== "string" || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }
    if (await store.findUserByEmail(email)) {
      return res.status(409).json({ message: "User already exists" });
    }
    await store.createUser({ name, email, passwordHash: await bcrypt.hash(password, 10) });
    res.status(201).json({ message: "User registered successfully" });
  });

  app.post("/api/users/login", async (req, res) => {
    const user = await store.findUserByEmail(text(req.body?.email).toLowerCase());
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    const token = jwt.sign({ userId: user.id }, jwtSecret, { expiresIn: "1h" });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  });

  app.get("/api/books", async (req, res) => res.json(await store.listBooks()));

  app.get("/api/books/:id", async (req, res) => {
    const id = positiveInt(req.params.id);
    const book = id && (await store.findBook(id));
    if (!book) return res.status(404).json({ message: "Book not found" });
    res.json(book);
  });

  app.get("/api/reviews", async (req, res) => {
    res.json(await store.listReviews({ search: text(req.query.search) }));
  });

  app.get("/api/reviews/:bookId", async (req, res) => {
    const bookId = positiveInt(req.params.bookId);
    res.json(bookId ? await store.listReviews({ bookId }) : []);
  });

  app.post("/api/reviews", requireLogin, async (req, res) => {
    const bookId = positiveInt(req.body?.bookId);
    const rating = positiveInt(req.body?.rating);
    const comment = text(req.body?.comment);
    if (!bookId || !comment || !rating || rating > 5) {
      return res.status(400).json({ message: "A book, a comment and a rating from 1 to 5 are required" });
    }
    const user = await store.findUserById(req.userId);
    if (!user) return res.status(401).json({ message: "Please log in first" });
    if (!(await store.findBook(bookId))) return res.status(404).json({ message: "Book not found" });

    const review = await store.createReview({ userId: user.id, bookId, username: user.name, rating, comment });
    res.status(201).json({ message: "Review added successfully", review });
  });

  app.use((req, res) => res.status(404).json({ message: "Not found" }));

  // Express recognises an error handler by its four arguments.
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    const status = error.status >= 400 && error.status < 500 ? error.status : 500;
    if (status === 500) {
      res.locals.reason = error.message || error.code || "unexpected error";
    }
    res.status(status).json({ message: status === 500 ? "Server error" : "Invalid request" });
  });

  return app;
};
