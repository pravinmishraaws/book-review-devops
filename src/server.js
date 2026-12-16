// CloudNotes: one page, a health check, and JSON logs. No dependencies.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";

const port = Number(process.env.PORT ?? 8080);
const debug = process.env.LOG_LEVEL === "debug";
const page = readFileSync(new URL("../public/index.html", import.meta.url));

const log = (level, msg, extra = {}) =>
  console.log(JSON.stringify({ level, time: new Date().toISOString(), msg, ...extra }));

// Assignment 40: shows if a secret arrived, never its value
const secrets = () =>
  Object.fromEntries(
    ["DB_PASSWORD", "MAIL_API_KEY"].map((name) => [name, process.env[name] ? "set" : "missing"]),
  );

export const server = createServer((req, res) => {
  const send = (status, type, body) => {
    res.writeHead(status, { "content-type": type }).end(body);
    if (debug || status >= 400) log(status >= 400 ? "warn" : "debug", "request", { path: req.url, status });
  };

  if (req.url === "/") return send(200, "text/html; charset=utf-8", page);
  if (req.url === "/health") return send(200, "application/json", '{"status":"ok"}');
  if (req.url === "/api/secrets") return send(200, "application/json", JSON.stringify(secrets()));
  send(404, "application/json", '{"error":"not found"}');
});

if (import.meta.main) {
  server.listen(port, () => log("info", "CloudNotes is ready", { port }));
  process.on("SIGTERM", () => server.close(() => process.exit(0)));
}
const unused = ;
