import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { evaluatePeer, peerUrls } from "../site/checker/trust-runtime.js";

const root = new URL("../site/", import.meta.url);

async function loadJson(path) {
  return JSON.parse(await readFile(new URL(path, root), "utf8"));
}

test("careful sample peer earns a connect verdict", async () => {
  const report = evaluatePeer({
    manifest: await loadJson("peers/good-clinic/agent-manifest.json"),
    network: await loadJson("peers/good-clinic/sunrise_clinic.network.json"),
    pageUrl: "https://clinic.example/",
  });
  assert.equal(report.verdict, "connect");
  assert.ok(report.score >= 75, "score was " + report.score);
  assert.equal(report.checks.some((c) => c.status === "fail"), false);
});

test("risky sample peer does not earn a connect verdict", async () => {
  const report = evaluatePeer({
    manifest: await loadJson("peers/risky-shop/agent-manifest.json"),
    network: await loadJson("peers/risky-shop/mega_deals.network.json"),
    pageUrl: "https://deals.example/",
  });
  assert.notEqual(report.verdict, "connect");
  const failed = report.checks.filter((c) => c.status === "fail").map((c) => c.id);
  assert.ok(failed.includes("peer-policy"), "failed: " + failed.join(","));
  assert.ok(failed.includes("risky-instructions"), "failed: " + failed.join(","));
  assert.ok(failed.includes("write-actions"), "failed: " + failed.join(","));
});

test("our own published files pass our own checker", async () => {
  const report = evaluatePeer({
    manifest: await loadJson("agent-manifest.json"),
    network: await loadJson("peerproof.network.json"),
    pageUrl: "https://peerproof.example/",
  });
  assert.equal(report.verdict, "connect");
  assert.equal(report.checks.some((c) => c.status === "fail"), false,
    JSON.stringify(report.checks.filter((c) => c.status === "fail")));
});

test("a published credential fails key safety", async () => {
  const manifest = await loadJson("peers/good-clinic/agent-manifest.json");
  manifest.llm_router.api_key = "not-a-real-key";
  const report = evaluatePeer({
    manifest,
    network: await loadJson("peers/good-clinic/sunrise_clinic.network.json"),
    pageUrl: "https://clinic.example/",
  });
  assert.equal(report.checks.find((c) => c.id === "key-safety").status, "fail");
  assert.notEqual(report.verdict, "connect");
});

test("plain http outside loopback fails transport", async () => {
  const report = evaluatePeer({
    manifest: await loadJson("peers/good-clinic/agent-manifest.json"),
    network: await loadJson("peers/good-clinic/sunrise_clinic.network.json"),
    pageUrl: "http://clinic.example/",
  });
  assert.equal(report.checks.find((c) => c.id === "transport").status, "fail");
});

test("peer network URL resolves to the manifest beside it", () => {
  const resolved = peerUrls("https://peer.example/agents/transit");
  assert.equal(resolved.manifestUrl, "https://peer.example/agents/agent-manifest.json");
  assert.equal(resolved.networkName, "transit");
});

import { validateNetwork, checkPeerSite, formatReportText } from "../site/checker/trust-runtime.js";

test("network validation catches duplicates, dangling refs and cycles", () => {
  const issues = validateNetwork({
    tools: [
      { name: "a", instructions: "x", tools: ["b", "ghost"] },
      { name: "b", instructions: "y", tools: ["a"] },
      { name: "b", instructions: "z", tools: [] },
    ],
  }, "a");
  const messages = issues.map((i) => i.message).join(" ");
  assert.match(messages, /Duplicate agent name 'b'/);
  assert.match(messages, /'ghost', which is not defined/);
  assert.match(messages, /Delegation cycle: a -> b -> a/);
  assert.ok(issues.every((i) => i.severity === "fail"));
});

test("a named network is judged as itself, not the first manifest entry", async () => {
  const goodManifest = await loadJson("peers/good-clinic/agent-manifest.json");
  const riskyManifest = await loadJson("peers/risky-shop/agent-manifest.json");
  const manifest = { ...goodManifest, networks: [...goodManifest.networks, ...riskyManifest.networks] };
  const report = evaluatePeer({
    manifest,
    network: await loadJson("peers/risky-shop/mega_deals.network.json"),
    pageUrl: "https://deals.example/",
    networkName: "mega_deals",
  });
  assert.equal(report.networkName, "mega_deals");
  assert.equal(report.frontAgent, "deals_assistant");
});

test("credential fields in the network file also fail key safety", async () => {
  const network = await loadJson("peers/good-clinic/sunrise_clinic.network.json");
  network.llm_config.api_key = "not-a-real-key";
  const report = evaluatePeer({
    manifest: await loadJson("peers/good-clinic/agent-manifest.json"),
    network,
    pageUrl: "https://clinic.example/",
  });
  assert.equal(report.checks.find((c) => c.id === "key-safety").status, "fail");
});

test("an origin on the peer deny list fails peer policy", async () => {
  const manifest = await loadJson("peers/good-clinic/agent-manifest.json");
  manifest.peer_policy.deny_origins = ["https://clinic.example"];
  const report = evaluatePeer({
    manifest,
    network: await loadJson("peers/good-clinic/sunrise_clinic.network.json"),
    pageUrl: "https://clinic.example/",
  });
  assert.equal(report.checks.find((c) => c.id === "peer-policy").status, "fail");
});

test("unbounded max_steps fails bounded execution", async () => {
  const network = await loadJson("peers/good-clinic/sunrise_clinic.network.json");
  network.max_steps = 100000;
  const report = evaluatePeer({
    manifest: await loadJson("peers/good-clinic/agent-manifest.json"),
    network,
    pageUrl: "https://clinic.example/",
  });
  assert.equal(report.checks.find((c) => c.id === "bounded-execution").status, "fail");
});

test("invalid JSON and unknown network names fail clearly", async () => {
  const badJson = async () => ({ ok: true, status: 200, async json() { throw new Error("bad"); } });
  await assert.rejects(checkPeerSite("https://peer.example/agents/", badJson), /not valid JSON/);

  const manifestOnly = async () => ({
    ok: true, status: 200,
    async json() { return { networks: [{ name: "other", front_man: "x", hocon: "./o.json" }] }; },
  });
  await assert.rejects(
    checkPeerSite("https://peer.example/agents/transit", manifestOnly),
    /no network named 'transit'/,
  );
});

test("report text carries score, verdict and every check", async () => {
  const report = evaluatePeer({
    manifest: await loadJson("peers/risky-shop/agent-manifest.json"),
    network: await loadJson("peers/risky-shop/mega_deals.network.json"),
    pageUrl: "https://deals.example/",
  });
  const text = formatReportText({ ...report, base: "https://deals.example/" });
  assert.match(text, /Score: \d+\/100/);
  assert.match(text, /\[FAIL\] Peer policy/);
  assert.match(text, /not a guarantee/);
});
