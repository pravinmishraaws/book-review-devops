// One JSON object per line on stdout, so Loki can parse it with `| json`.
const { trace } = require("@opentelemetry/api");

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const threshold = LEVELS[process.env.LOG_LEVEL] ?? LEVELS.info;

function write(level, msg, fields = {}) {
  if (LEVELS[level] < threshold) return;
  const span = trace.getActiveSpan()?.spanContext();
  console.log(
    JSON.stringify({
      level,
      time: new Date().toISOString(),
      msg,
      ...fields,
      ...(span && { trace_id: span.traceId }),
    })
  );
}

module.exports = Object.fromEntries(
  Object.keys(LEVELS).map((level) => [level, (msg, fields) => write(level, msg, fields)])
);
