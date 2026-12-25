import { checkPeerSite, formatReportText, peerUrls } from "./checker/trust-runtime.js";
import { askPeer } from "./checker/peer-ask.js";
import { rememberReport } from "./site-actions.js";

const $ = (id) => document.getElementById(id);
const input = $("peer-url");
const button = $("check-button");
const status = $("status");
const consentSection = $("consent");
const reportSection = $("report");
const askSection = $("ask");

const VERDICTS = {
  "connect": "Connect — published files look careful. Consent still comes first.",
  "caution": "Caution — read the warnings before connecting.",
  "do-not-connect": "Do not connect — serious trust problems in the published files.",
};

let pendingTarget = null;
let lastReport = null;

function renderReport(report) {
  lastReport = report;
  $("report-subject").textContent =
    (report.networkName || "unknown network") + " · front agent " +
    (report.frontAgent || "unknown") + " · " + report.base;
  $("report-score").textContent = String(report.score);
  const verdict = $("report-verdict");
  verdict.textContent = VERDICTS[report.verdict];
  verdict.className = "verdict " + report.verdict;
  $("report-description").textContent = report.description || "";

  const list = $("report-checks");
  list.replaceChildren(...report.checks.map((item) => {
    const li = document.createElement("li");
    const tag = document.createElement("span");
    tag.className = "tag " + item.status;
    tag.textContent = item.status;
    const body = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = item.label;
    const detail = document.createElement("span");
    detail.className = "detail";
    detail.textContent = item.detail;
    body.append(title, detail);
    li.append(tag, body);
    return li;
  }));

  reportSection.hidden = false;

  // Ask-peer panel: suggest the peer's own router/model, visitor can edit.
  const router = report.manifest?.llm_router || {};
  if (router.byok_router || router.base_url) {
    $("router-url").value = router.byok_router || router.base_url;
  }
  const modelHint = report.network?.llm_config?.model_name;
  if (modelHint && !$("model-name").value) $("model-name").value = modelHint;

  $("ask-detail").textContent =
    "Front agent " + (report.frontAgent || "unknown") + " at " + report.base +
    " will answer using its published instructions, on your key and router below.";
  const warning = $("ask-warning");
  if (report.verdict === "do-not-connect") {
    warning.hidden = false;
    warning.textContent =
      "PeerProof said do not connect. Asking still runs this peer's instructions on " +
      "your model key, so only continue if you understand the failed checks above. " +
      "Do not paste passwords, keys or personal details into the question.";
  } else {
    warning.hidden = true;
    warning.textContent = "";
  }
  if (report.sampleQueries?.length) {
    $("ask-question").placeholder = report.sampleQueries[0];
  }
  $("ask-answer").hidden = true;
  $("ask-status").textContent = "";
  askSection.hidden = false;
  reportSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Consent first: no peer origin is contacted until the visitor approves a
// card naming exactly what will be fetched.
function requestCheck(address) {
  const target = (address || input.value).trim();
  if (!target) {
    status.textContent = "Paste an agent website address first, or pick a sample peer.";
    status.className = "error";
    return;
  }
  let resolved;
  try {
    resolved = peerUrls(target);
  } catch {
    status.textContent = "That address does not look like a valid URL.";
    status.className = "error";
    return;
  }
  pendingTarget = target;
  const origin = new URL(resolved.manifestUrl).origin;
  $("consent-detail").textContent =
    "PeerProof will read " + resolved.manifestUrl +
    (resolved.networkName ? " and load its '" + resolved.networkName + "' network" : "") +
    " from origin " + origin + ", in your browser.";
  consentSection.hidden = false;
  status.className = "";
  status.textContent = "";
  consentSection.scrollIntoView({ behavior: "smooth", block: "start" });
  $("consent-approve").focus();
}

async function runCheck() {
  const target = pendingTarget;
  pendingTarget = null;
  consentSection.hidden = true;
  if (!target) return;
  button.disabled = true;
  status.className = "";
  status.textContent = "Reading the peer's public agent files...";
  try {
    const report = await checkPeerSite(target);
    rememberReport(report);
    renderReport(report);
    status.textContent = "Done. Report below.";
  } catch (error) {
    reportSection.hidden = true;
    askSection.hidden = true;
    status.className = "error";
    status.textContent = "Could not check that site: " + error.message +
      " It may not publish an agent manifest, or its files may not allow cross-origin reads (CORS).";
  } finally {
    button.disabled = false;
  }
}

button.addEventListener("click", () => requestCheck());
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") requestCheck();
});
for (const sample of document.querySelectorAll("[data-sample]")) {
  sample.addEventListener("click", () => {
    input.value = new URL(sample.dataset.sample, location.href).href;
    requestCheck(sample.dataset.sample);
  });
}
$("consent-approve").addEventListener("click", runCheck);
$("consent-cancel").addEventListener("click", () => {
  pendingTarget = null;
  consentSection.hidden = true;
  status.textContent = "Cancelled. No site was contacted.";
});

$("copy-report").addEventListener("click", async () => {
  if (!lastReport) return;
  try {
    await navigator.clipboard.writeText(formatReportText(lastReport));
    status.className = "";
    status.textContent = "Report copied.";
  } catch {
    status.className = "error";
    status.textContent = "Copy failed in this browser; use Download JSON instead.";
  }
});

$("download-report").addEventListener("click", () => {
  if (!lastReport) return;
  const { manifest, network, ...report } = lastReport;
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "peerproof-report-" + (lastReport.networkName || "peer") + ".json";
  link.click();
  URL.revokeObjectURL(url);
});

$("clear-key").addEventListener("click", () => {
  $("api-key").value = "";
  $("settings-status").textContent = "Key cleared from this page.";
});

$("ask-button").addEventListener("click", async () => {
  if (!lastReport) return;
  const askStatus = $("ask-status");
  const answerBox = $("ask-answer");
  const askButton = $("ask-button");
  askButton.disabled = true;
  askStatus.className = "";
  askStatus.textContent = "Asking the peer on your key...";
  answerBox.hidden = true;
  try {
    const result = await askPeer({
      network: lastReport.network,
      frontAgent: lastReport.frontAgent,
      question: $("ask-question").value,
      routerUrl: $("router-url").value.trim(),
      model: $("model-name").value.trim(),
      apiKey: $("api-key").value,
    });
    answerBox.textContent = result.answer;
    answerBox.hidden = false;
    askStatus.textContent = "Answered by " + result.model + " via " + result.routerOrigin +
      ". The peer site was not contacted and never saw your key.";
  } catch (error) {
    askStatus.className = "error";
    askStatus.textContent = error.message;
  } finally {
    askButton.disabled = false;
  }
});
