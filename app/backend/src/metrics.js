// Prometheus metrics, served at /metrics.
const client = require("prom-client");

const register = new client.Registry();
client.collectDefaultMetrics({ register });

const labelNames = ["method", "handler", "status"];

const requests = new client.Counter({
  name: "http_requests_total",
  help: "Total number of HTTP requests",
  labelNames,
  registers: [register],
});

const duration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request duration in seconds",
  labelNames,
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [register],
});

function observe(labels, seconds) {
  requests.inc(labels);
  duration.observe(labels, seconds);
}

module.exports = { register, observe };
