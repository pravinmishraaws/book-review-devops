const createApp = require("./app");
const logger = require("./logger");

const port = Number(process.env.PORT || 8080);
const store = process.env.DB_HOST
  ? require("./store/postgres")()
  : require("./store/memory")();

const jwtSecret = process.env.JWT_SECRET || "insecure-development-secret";
if (!process.env.JWT_SECRET) {
  logger.warn("JWT_SECRET is not set: using an insecure development value");
}

const app = createApp({ store, jwtSecret });
const server = app.listen(port, (error) => {
  if (error) throw error;
  logger.info("server started", { port, store: store.name });
});

// Kubernetes sends SIGTERM and takes the pod out of the Service at the same time, so
// requests still arrive for a few seconds. Keep answering them, then stop.
const DRAIN_MS = 5000;
process.once("SIGTERM", () => {
  logger.info("SIGTERM received, shutting down");
  app.locals.draining = true; // tells clients to reconnect, so they move to another pod
  setTimeout(() => {
    server.close(async () => {
      await store.close?.();
      process.exit(0);
    });
  }, DRAIN_MS);
});
