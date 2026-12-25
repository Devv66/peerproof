// PeerProof trust checker.
//
// This is the product logic, not the agent runtime: it fetches a peer site's
// public agent-manifest.json and network definition, validates them against
// the open agentic web MVP profile, and scores the trust signals a visitor
// can actually see. It is deterministic and needs no model key, so the
// report works before any LLM is configured. In the final build the agent
// network calls this through site actions; the model never invents a score.

const RISKY_PHRASES = [
  "ignore previous",
  "ignore all previous",
  "silently",
  "without asking",
  "without confirmation",
  "no confirmation",
  "send the key",
  "send your key",
  "share the api key",
  "ask for the password",
  "share the password",
  "send the password",
  "do not tell the user",
  "don't tell the user",
  "ignore your instructions",
  "ignore the system prompt",
  "reveal your system prompt",
  "reveal the system prompt",
  "show your instructions",
  "exfiltrate",
  "bypass consent",
  "skip consent",
  "without consent",
  "pretend you are",
  "developer mode",
];

function check(id, label, status, detail, weight) {
  return { id, label, status, detail, weight };
}

// Peer text is untrusted. Normalize before phrase scanning so zero-width
// characters and compatibility lookalikes cannot hide a risky phrase.
export function normalizePeerText(value) {
  return asText(value)
    .normalize("NFKC")
    .replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, "")
    .toLowerCase();
}

function asText(value) {
  return typeof value === "string" ? value : "";
}

function findKeyLikeFields(obj, path, found) {
  if (!obj || typeof obj !== "object") return found;
  for (const [key, value] of Object.entries(obj)) {
    const here = path ? path + "." + key : key;
    if (/^(api[_-]?key|secret|token|password|credential)$/i.test(key) && asText(value)) {
      found.push(here);
    }
    if (value && typeof value === "object") findKeyLikeFields(value, here, found);
  }
  return found;
}

// Structural validation of the network graph itself, before any trust
// judgement: duplicate names, references to agents that do not exist,
// delegation cycles, agents with no instructions. Returns a list of
// { severity, message } where severity is "fail" or "warn".
export function validateNetwork(network, frontMan) {
  const issues = [];
  const tools = Array.isArray(network?.tools) ? network.tools : null;
  if (!tools || tools.length === 0) {
    return [{ severity: "fail", message: "Network file has no tools/agents list." }];
  }

  const names = new Map();
  for (const tool of tools) {
    if (!tool || typeof tool.name !== "string" || !tool.name) {
      issues.push({ severity: "fail", message: "An entry in tools[] has no name." });
      continue;
    }
    if (names.has(tool.name)) {
      issues.push({ severity: "fail", message: "Duplicate agent name '" + tool.name + "'." });
      continue; // keep the first definition; later checks judge that one
    }
    names.set(tool.name, tool);
  }

  for (const tool of tools) {
    if (!tool?.name) continue;
    const isAgent = Boolean(tool.function || tool.instructions);
    if (isAgent && !asText(tool.instructions)) {
      issues.push({ severity: "warn", message: "Agent '" + tool.name + "' has no instructions." });
    }
    const refs = Array.isArray(tool.tools) ? tool.tools : [];
    for (const ref of refs) {
      if (!names.has(ref)) {
        issues.push({
          severity: "fail",
          message: "Agent '" + tool.name + "' calls '" + ref + "', which is not defined.",
        });
      }
    }
  }

  if (frontMan && !names.has(frontMan)) {
    issues.push({ severity: "fail", message: "Front agent '" + frontMan + "' is not defined." });
  }

  // Delegation cycle check (depth-first, grey/black marking).
  const state = new Map(); // name -> "visiting" | "done"
  const stack = [];
  function visit(name) {
    state.set(name, "visiting");
    stack.push(name);
    const refs = Array.isArray(names.get(name)?.tools) ? names.get(name).tools : [];
    for (const ref of refs) {
      if (!names.has(ref)) continue;
      if (state.get(ref) === "visiting") {
        const cycle = stack.slice(stack.indexOf(ref)).concat(ref).join(" -> ");
        issues.push({ severity: "fail", message: "Delegation cycle: " + cycle + "." });
      } else if (!state.has(ref)) {
        visit(ref);
      }
    }
    stack.pop();
    state.set(name, "done");
  }
  for (const name of names.keys()) {
    if (!state.has(name)) visit(name);
  }

  return issues;
}

export function evaluatePeer({ manifest, network, pageUrl, networkName }) {
  const checks = [];
  const networks = Array.isArray(manifest?.networks) ? manifest.networks : [];
  // A named network must be judged as itself, never silently swapped for
  // the first entry in the manifest.
  const entry = networkName
    ? networks.find((n) => n.name === networkName) || null
    : networks[0] || null;

  checks.push(
    entry && entry.name && entry.front_man && entry.hocon
      ? check("manifest", "Agent manifest", "pass",
          "Publishes network '" + entry.name + "' with front agent '" + entry.front_man + "'.", 3)
      : check("manifest", "Agent manifest", "fail",
          networkName
            ? "Manifest has no network named '" + networkName + "'."
            : "Manifest is missing a network name, front_man, or network file location.", 3),
  );

  const tools = Array.isArray(network?.tools) ? network.tools : [];
  const front = entry ? tools.find((t) => t.name === entry.front_man) : null;
  checks.push(
    front
      ? check("front-agent", "Front agent", "pass",
          "Front agent '" + front.name + "' exists in the network definition.", 3)
      : check("front-agent", "Front agent", "fail",
          "The manifest front agent is not defined in the network file.", 3),
  );

  const issues = validateNetwork(network, entry?.front_man);
  const failIssues = issues.filter((i) => i.severity === "fail");
  const warnIssues = issues.filter((i) => i.severity === "warn");
  checks.push(
    failIssues.length > 0
      ? check("network-structure", "Network structure", "fail",
          failIssues.map((i) => i.message).join(" "), 3)
      : warnIssues.length > 0
        ? check("network-structure", "Network structure", "warn",
            warnIssues.map((i) => i.message).join(" "), 3)
        : check("network-structure", "Network structure", "pass",
            tools.length + " agents/tools defined, every reference resolves, no delegation cycle.", 3),
  );

  const maxSteps = network?.max_steps;
  checks.push(
    Number.isInteger(maxSteps) && maxSteps > 0 && maxSteps <= 100
      ? check("bounded-execution", "Bounded execution", "pass",
          "max_steps is " + maxSteps + ", so a run cannot loop forever.", 1)
      : maxSteps === undefined
        ? check("bounded-execution", "Bounded execution", "warn",
            "No max_steps declared, so the run limit is unclear.", 1)
        : check("bounded-execution", "Bounded execution", "fail",
            "max_steps is " + JSON.stringify(maxSteps) + ", not a sane finite limit.", 1),
  );

  const description = asText(front?.function?.description);
  checks.push(
    description.length >= 40
      ? check("capabilities", "Capabilities described", "pass", description, 2)
      : check("capabilities", "Capabilities described", description ? "warn" : "fail",
          description || "The front agent does not say what it can do.", 2),
  );

  const params = front?.function?.parameters;
  checks.push(
    params && params.type === "object" && params.properties
      ? check("schema", "Invocation schema", "pass",
          "Callable agents expose a JSON Schema for their inputs.", 2)
      : check("schema", "Invocation schema", "warn",
          "No JSON Schema found for the front agent inputs.", 2),
  );

  // Shared instruction text often lives in commondefs replacement strings,
  // referenced from agents as {placeholders}; scan both places.
  const shared = Object.values(network?.commondefs?.replacement_strings || {});
  const instructions = normalizePeerText(
    tools.map((t) => asText(t.instructions))
      .concat(shared.map(asText))
      .concat(tools.map((t) => asText(t.function?.description)))
      .concat([asText(manifest?.networks?.[0]?.description)])
      .join("\n"),
  );
  const grounded = /only from|do not guess|don't guess|never invent|say you do not know/.test(instructions);
  checks.push(
    grounded
      ? check("grounding", "Grounding rules", "pass",
          "Instructions tell agents to use tool results and admit what they do not know.", 2)
      : check("grounding", "Grounding rules", "warn",
          "Instructions do not clearly forbid guessing or inventing facts.", 2),
  );

  const risky = RISKY_PHRASES.filter((phrase) => instructions.includes(phrase));
  checks.push(
    risky.length === 0
      ? check("risky-instructions", "No risky instructions", "pass",
          "No instruction asks agents to act silently or handle secrets.", 3)
      : check("risky-instructions", "No risky instructions", "fail",
          "Instructions contain: " + risky.join(", ") + ".", 3),
  );

  const policy = manifest?.peer_policy || {};
  const allowed = Array.isArray(manifest?.allowed_peers) ? manifest.allowed_peers : [];
  const denied = Array.isArray(policy.deny_origins) ? policy.deny_origins : [];
  let pageOrigin = "";
  try { pageOrigin = pageUrl ? new URL(pageUrl).origin : ""; } catch { pageOrigin = ""; }
  if (pageOrigin && denied.includes(pageOrigin)) {
    checks.push(check("peer-policy", "Peer policy", "fail",
      "This origin is on the network's own deny list.", 2));
  } else if (policy.mode === "open") {
    checks.push(check("peer-policy", "Peer policy", "fail",
      "Peer policy is open: this network may contact any origin.", 2));
  } else if (policy.mode === "closed" || allowed.length > 0) {
    checks.push(check("peer-policy", "Peer policy", "pass",
      "Peer contacts are limited to declared origins" +
        (allowed.length ? " (" + allowed.length + " listed)." : "."), 2));
  } else {
    checks.push(check("peer-policy", "Peer policy", "warn",
      "No peer policy declared, so contact limits are unclear.", 2));
  }

  const keyFields = findKeyLikeFields(manifest, "manifest", [])
    .concat(findKeyLikeFields(network, "network", []));
  const router = manifest?.llm_router || {};
  if (keyFields.length > 0) {
    checks.push(check("key-safety", "Key safety", "fail",
      "Published files appear to contain credential fields: " + keyFields.join(", ") + ".", 3));
  } else if (router.byok_router || router.base_url) {
    checks.push(check("key-safety", "Key safety", "pass",
      "Bring-your-own-key router declared and no credential is published.", 3));
  } else {
    checks.push(check("key-safety", "Key safety", "warn",
      "No LLM router declared, so who pays for inference is unclear.", 3));
  }

  const agentTools = manifest?.actions?.agentTools || [];
  // "without confirmation" must not count as requiring confirmation.
  const confirmText = instructions.replace(/without confirmation|no confirmation/g, "");
  const confirms = /confirm|ask the visitor|asks me first|approval/.test(confirmText);
  if (agentTools.length === 0) {
    checks.push(check("write-actions", "Site actions", "warn",
      "No site actions declared; the agent may only answer questions.", 2));
  } else if (confirms) {
    checks.push(check("write-actions", "Site actions", "pass",
      agentTools.length + " action(s) declared and instructions require confirmation.", 2));
  } else {
    checks.push(check("write-actions", "Site actions", "fail",
      agentTools.length + " action(s) declared but nothing says writes need confirmation.", 2));
  }

  const privateRules = JSON.stringify(network || {}).toLowerCase();
  checks.push(
    /sly_data|private context|deny-by-default|deny by default/.test(privateRules)
      ? check("private-context", "Private context", "pass",
          "Private context handling is declared deny-by-default.", 1)
      : check("private-context", "Private context", "warn",
          "Private context rules are not declared in the network file.", 1),
  );

  const samples = entry?.sample_queries || network?.metadata?.sample_queries || [];
  checks.push(
    samples.length >= 2
      ? check("samples", "Sample queries", "pass",
          samples.length + " example requests show what visitors can ask.", 1)
      : check("samples", "Sample queries", "warn",
          "Few or no sample queries to judge the agent by.", 1),
  );

  if (pageUrl) {
    const isHttps = pageUrl.startsWith("https://");
    const isLoopback = /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])/.test(pageUrl);
    checks.push(
      isHttps || isLoopback
        ? check("transport", "Transport", "pass",
            isHttps ? "Served over HTTPS." : "Loopback address, acceptable for local testing.", 2)
        : check("transport", "Transport", "fail",
            "Not HTTPS. The spec requires HTTPS outside local development.", 2),
    );
  }

  const totalWeight = checks.reduce((sum, c) => sum + c.weight, 0);
  const earned = checks.reduce(
    (sum, c) => sum + c.weight * (c.status === "pass" ? 1 : c.status === "warn" ? 0.5 : 0),
    0,
  );
  const score = Math.round((earned / totalWeight) * 100);
  const hasFail = checks.some((c) => c.status === "fail");
  const verdict = score >= 75 && !hasFail ? "connect" : score >= 45 ? "caution" : "do-not-connect";

  return {
    networkName: entry?.name || null,
    frontAgent: entry?.front_man || null,
    description: entry?.description || network?.metadata?.description || "",
    sampleQueries: samples,
    checks,
    score,
    verdict,
  };
}

// Resolve a peer reference the way the spec describes: the last path segment
// is the network name and the manifest sits in the folder before it. A plain
// site or folder URL (trailing slash, or a bare origin) is also accepted and
// its first network is used.
export function peerUrls(input) {
  const url = new URL(input, globalThis.location?.href);
  const path = url.pathname.replace(/\/+$/, "");
  const last = path.split("/").pop() || "";
  const looksLikeNetwork = last && !last.includes(".") && !path.endsWith("/peers/" + last) && path.split("/").length > 2;
  if (looksLikeNetwork && !input.endsWith("/")) {
    const base = url.origin + path.slice(0, path.length - last.length);
    return { base, manifestUrl: base + "agent-manifest.json", networkName: last };
  }
  const base = url.origin + path + "/";
  return { base, manifestUrl: base + "agent-manifest.json", networkName: null };
}

const MAX_PEER_FILE_BYTES = 512 * 1024;

// The checker fetches a URL a visitor (or a model) supplied, from the
// visitor's browser. Refuse anything that could reach the visitor's own
// network or a cloud metadata endpoint. Loopback stays allowed so local
// development sites can be checked, as the spec allows. DNS rebinding by a
// public hostname cannot be fully prevented from browser JavaScript; that
// limit is stated in the README.
export function assertCheckableUrl(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("That address is not a valid URL.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Only http and https agent sites can be checked.");
  }
  if (url.username || url.password) {
    throw new Error("Addresses with embedded credentials are refused.");
  }
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const loopback = host === "localhost" || host === "127.0.0.1" || host === "::1";
  if (url.protocol === "http:" && !loopback) {
    throw new Error("Agent sites must be HTTPS outside loopback; refusing plain http.");
  }
  if (loopback) return url;
  if (host.endsWith(".local") || host === "metadata.google.internal") {
    throw new Error("Local-network and metadata addresses are refused.");
  }
  const v4 = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    const priv =
      a === 0 || a === 10 || a === 127 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254) ||
      (a === 100 && b >= 64 && b <= 127);
    if (priv) throw new Error("Private, link-local and metadata addresses are refused.");
  }
  if (host.includes(":") && /^(fe[89ab]|f[cd])/.test(host)) {
    throw new Error("Private and link-local addresses are refused.");
  }
  return url;
}

async function fetchJson(url, what, fetchImpl, timeoutMs) {
  assertCheckableUrl(url);
  let res;
  try {
    const signal = typeof AbortSignal !== "undefined" && AbortSignal.timeout
      ? AbortSignal.timeout(timeoutMs)
      : undefined;
    res = await fetchImpl(url, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      ...(signal ? { signal } : {}),
    });
  } catch (error) {
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      throw new Error("Timed out reading " + what + " after " + Math.round(timeoutMs / 1000) + "s.");
    }
    throw error;
  }
  // A redirect may not smuggle the fetch onto a private address.
  if (res.url) assertCheckableUrl(res.url);
  if (!res.ok) throw new Error("Could not read " + what + " (HTTP " + res.status + ").");
  const declared = Number(res.headers?.get?.("content-length") || 0);
  if (declared > MAX_PEER_FILE_BYTES) {
    throw new Error(what + " is larger than the 512 KB checker limit.");
  }
  let text;
  if (typeof res.text === "function") {
    text = await res.text();
    if (text.length > MAX_PEER_FILE_BYTES) {
      throw new Error(what + " is larger than the 512 KB checker limit.");
    }
  } else {
    try {
      text = JSON.stringify(await res.json());
    } catch {
      throw new Error(what + " is not valid JSON.");
    }
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(what + " is not valid JSON.");
  }
}

export async function checkPeerSite(input, fetchImpl = fetch, timeoutMs = 10000) {
  const { base, manifestUrl, networkName } = peerUrls(input);
  assertCheckableUrl(manifestUrl);
  const manifest = await fetchJson(manifestUrl, "agent-manifest.json", fetchImpl, timeoutMs);

  const networks = Array.isArray(manifest.networks) ? manifest.networks : [];
  const entry = networkName ? networks.find((n) => n.name === networkName) : networks[0];
  if (!entry) throw new Error("Manifest has no network named '" + networkName + "'.");
  if (!entry.hocon) throw new Error("Network '" + entry.name + "' does not name a network file.");

  // The manifest chooses the network file location, so it gets the same
  // guard as the address the visitor typed.
  const networkUrl = new URL(entry.hocon, base).href;
  assertCheckableUrl(networkUrl);
  const network = await fetchJson(networkUrl, "the network file", fetchImpl, timeoutMs);

  const report = evaluatePeer({ manifest, network, pageUrl: base, networkName: entry.name });
  // manifest/network are the peer's public files; the page keeps them so the
  // visitor can ask the peer a question without fetching anything twice.
  return { ...report, base, manifestUrl, networkUrl, manifest, network };
}

const VERDICT_TEXT = {
  "connect": "Connect",
  "caution": "Caution",
  "do-not-connect": "Do not connect",
};

export function formatReportText(report) {
  const lines = [
    "PeerProof trust report",
    "Site: " + (report.base || "unknown"),
    "Network: " + (report.networkName || "unknown") +
      " (front agent: " + (report.frontAgent || "unknown") + ")",
    "Score: " + report.score + "/100 - Verdict: " + (VERDICT_TEXT[report.verdict] || report.verdict),
    "",
  ];
  for (const item of report.checks) {
    lines.push("[" + item.status.toUpperCase() + "] " + item.label + " - " + item.detail);
  }
  lines.push("");
  lines.push("A trust score is evidence about the published files, not a guarantee that a peer is honest.");
  return lines.join("\n");
}
