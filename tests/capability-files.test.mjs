import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validateNetwork } from "../site/checker/trust-runtime.js";
import { actionDefinitions, registerActions } from "../site/site-actions.js";
import { access } from "node:fs/promises";

const root = new URL("../site/", import.meta.url);

async function loadJson(path) {
  return JSON.parse(await readFile(new URL(path, root), "utf8"));
}

// Our own published capability files must agree with each other and with
// the code: manifest names the network, the network names the actions,
// the actions exist in site-actions.js.
test("peerproof capability files are internally consistent", async () => {
  const manifest = await loadJson("agent-manifest.json");
  const network = await loadJson("peerproof.network.json");
  const links = await loadJson("links.json");

  assert.equal(manifest.brand, "PeerProof");
  assert.equal(manifest.networks.length, 1);
  const entry = manifest.networks[0];
  assert.equal(entry.name, "peerproof");
  assert.equal(entry.hocon, "./peerproof.network.json");
  assert.ok(entry.sample_queries.length >= 2);
  assert.equal(manifest.peer_policy.mode, "closed");
  assert.ok(manifest.llm_router.byok_router.startsWith("https://"));
  assert.equal(JSON.stringify(manifest).includes("api_key"), false);
  assert.ok(links.networks.peerproof !== undefined);

  assert.deepEqual(validateNetwork(network, entry.front_man), []);
  assert.ok(Number.isInteger(network.max_steps) && network.max_steps > 0);

  const toolNames = network.tools.map((t) => t.name);
  const registered = [];
  registerActions({ register: (d) => registered.push(d) });
  assert.deepEqual(registered.map((d) => d.name), actionDefinitions.map((d) => d.name));
  for (const actionName of manifest.actions.agentTools) {
    const def = actionDefinitions.find((d) => d.name === actionName);
    assert.ok(def, "missing handler for " + actionName);
    assert.equal(def.effect, "read");
    assert.ok(toolNames.includes("website_" + actionName),
      "network missing toolbox entry website_" + actionName);
  }
  // The official browser runtime is present and the page mounts it.
  await access(new URL("runtime/index.js", root));
  await access(new URL("runtime/LICENSE.txt", root));
  await access(new URL("bridge/action-bridge.html", root));
  await access(new URL("bridge/bridge-actions.js", root));
  const indexHtml = await readFile(new URL("index.html", root), "utf8");
  assert.match(indexHtml, /id="agent-app"/);
  assert.match(indexHtml, /src="\.\/site\.js"/);
  const guide = network.tools.find((t) => t.name === entry.front_man);
  for (const ref of guide.tools) assert.ok(toolNames.includes(ref), "dangling ref " + ref);
});

test("sample peer capability files are internally consistent", async () => {
  for (const [folder, networkFile] of [
    ["peers/good-clinic/", "sunrise_clinic.network.json"],
    ["peers/risky-shop/", "mega_deals.network.json"],
  ]) {
    const manifest = await loadJson(folder + "agent-manifest.json");
    const network = await loadJson(folder + networkFile);
    const entry = manifest.networks[0];
    assert.deepEqual(validateNetwork(network, entry.front_man), [], folder);
    const toolNames = network.tools.map((t) => t.name);
    for (const actionName of manifest.actions.agentTools) {
      assert.ok(toolNames.includes("website_" + actionName), folder + actionName);
    }
    // The actions module the manifest promises must actually exist.
    const mod = await import(new URL(folder + manifest.actions.module.replace("./", ""), root));
    for (const actionName of manifest.actions.agentTools) {
      assert.ok(mod.actions[actionName], folder + " handler " + actionName);
    }
  }
});
