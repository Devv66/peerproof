import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { askPeer, expandInstructions } from "../site/checker/peer-ask.js";

const root = new URL("../site/", import.meta.url);

async function loadJson(path) {
  return JSON.parse(await readFile(new URL(path, root), "utf8"));
}

test("peer question goes to the visitor router only, key in header", async () => {
  const network = await loadJson("peers/good-clinic/sunrise_clinic.network.json");
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return {
      ok: true,
      status: 200,
      async json() {
        return { model: "test-model", choices: [{ message: { content: "We open at 9." } }] };
      },
    };
  };
  const result = await askPeer({
    network,
    frontAgent: "clinic_assistant",
    question: "When do you open?",
    routerUrl: "https://api.otari.ai/api/v1",
    model: "test-model",
    apiKey: "visitor-key-123",
    fetchImpl,
  });
  assert.equal(result.answer, "We open at 9.");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.otari.ai/api/v1/chat/completions");
  assert.equal(calls[0].options.headers.Authorization, "Bearer visitor-key-123");
  const body = JSON.parse(calls[0].options.body);
  assert.match(body.messages[0].content, /Sunrise Clinic/);
  assert.equal(body.messages[1].content, "When do you open?");
  // The key must not ride inside the prompt sent to the model.
  assert.equal(calls[0].options.body.includes("visitor-key-123"), false);
});

test("shared instruction placeholders are expanded before asking", async () => {
  const network = await loadJson("peerproof.network.json");
  const text = expandInstructions(network, "peerproof_guide");
  assert.match(text, /PeerProof website/);
  assert.match(text, /deny-by-default/);
  assert.equal(text.includes("{grounding_rules}"), false);
  assert.equal(text.includes("{site_name}"), false);
});

test("asking without a key or over plain http is refused", async () => {
  const network = await loadJson("peers/good-clinic/sunrise_clinic.network.json");
  await assert.rejects(
    askPeer({
      network, frontAgent: "clinic_assistant", question: "Hi",
      routerUrl: "https://api.otari.ai/api/v1", model: "m", apiKey: "",
      fetchImpl: async () => { throw new Error("must not be called"); },
    }),
    /your own model key/,
  );
  await assert.rejects(
    askPeer({
      network, frontAgent: "clinic_assistant", question: "Hi",
      routerUrl: "http://router.example/v1", model: "m", apiKey: "k",
      fetchImpl: async () => { throw new Error("must not be called"); },
    }),
    /HTTPS/,
  );
});

test("router errors surface the status, never the key", async () => {
  const network = await loadJson("peers/good-clinic/sunrise_clinic.network.json");
  await assert.rejects(
    askPeer({
      network, frontAgent: "clinic_assistant", question: "Hi",
      routerUrl: "https://api.otari.ai/api/v1", model: "m", apiKey: "visitor-key-123",
      fetchImpl: async () => ({ ok: false, status: 401, async json() { return {}; } }),
    }),
    (error) => /HTTP 401/.test(error.message) && !error.message.includes("visitor-key-123"),
  );
});
