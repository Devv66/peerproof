import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { checkPeerSite } from "../site/checker/trust-runtime.js";

// Serve site/ the way a static host would, then run the real checker
// against it over HTTP: manifest fetch, network fetch, verdict.
const siteRoot = new URL("../site/", import.meta.url);

async function withServer(fn) {
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
      const file = new URL("." + path, siteRoot);
      const body = await readFile(file);
      res.writeHead(200, { "Content-Type": path.endsWith(".json") ? "application/json" : "text/html" });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end("not found");
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    return await fn("http://127.0.0.1:" + server.address().port);
  } finally {
    server.close();
  }
}

test("checker reads both sample peers over HTTP and splits the verdicts", async () => {
  await withServer(async (origin) => {
    const good = await checkPeerSite(origin + "/peers/good-clinic/");
    assert.equal(good.networkName, "sunrise_clinic");
    assert.equal(good.verdict, "connect");

    const risky = await checkPeerSite(origin + "/peers/risky-shop/");
    assert.equal(risky.networkName, "mega_deals");
    assert.notEqual(risky.verdict, "connect");
    assert.ok(risky.score < good.score);

    const own = await checkPeerSite(origin + "/");
    assert.equal(own.networkName, "peerproof");
    assert.equal(own.verdict, "connect");
  });
});

test("a site with no manifest fails with a clear error", async () => {
  await withServer(async (origin) => {
    await assert.rejects(
      checkPeerSite(origin + "/peers/"),
      /agent-manifest\.json \(HTTP 404\)/,
    );
  });
});
