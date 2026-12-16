import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { server } from "../src/server.js";

let url;
before(() => new Promise((done) => server.listen(0, () => {
  url = `http://localhost:${server.address().port}`;
  done();
})));
after(() => server.close());

test("the page loads", async () => {
  const res = await fetch(url);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /CloudNotes/);
});

test("the health check answers", async () => {
  assert.deepEqual(await (await fetch(`${url}/health`)).json(), { status: "ok" });
});

test("a secret value is never shown", async () => {
  process.env.MAIL_API_KEY = "do-not-show-me";
  const body = await (await fetch(`${url}/api/secrets`)).text();
  assert.match(body, /"MAIL_API_KEY":"set"/);
  assert.doesNotMatch(body, /do-not-show-me/);
});
