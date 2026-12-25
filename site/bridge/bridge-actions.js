// The actions PeerProof shares with other agent sites through its bridge.
// When another site's assistant calls the peerproof network, the bridge
// loads this module in a hidden frame on this site's origin. The trust
// check returns only a scored report about public files, so it is shared
// with every caller; private, link-local and metadata target addresses
// are refused by the checker itself. Page state (the last report a
// visitor saw) is never shared: get_trust_report says so plainly here.

import { checkPeerSite } from "../checker/trust-runtime.js";

export function registerActions(actions) {
  actions.register({
    name: "check_agent_site",
    description:
      "Fetch a peer agentic website's public agent manifest and network file and return a deterministic trust report with score, verdict and per-check reasons. Private, link-local and metadata addresses are refused.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Peer site or peer network URL to check." },
      },
      required: ["url"],
      additionalProperties: false,
    },
    async execute({ url }) {
      try {
        const report = await checkPeerSite(url);
        const { manifest, network, ...rest } = report;
        return rest;
      } catch (error) {
        return { ok: false, reason: String(error?.message || error) };
      }
    },
  });

  actions.register({
    name: "get_trust_report",
    description:
      "On the PeerProof page this returns the visitor's latest report. Through the bridge there is no page, so it always reports that no check has run in this context.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    async execute() {
      return {
        ok: false,
        reason: "No trust check has run in this bridge context. Call check_agent_site with an address.",
      };
    },
  });

  actions.register({
    name: "list_sample_peers",
    description: "List the bundled sample peer sites on the PeerProof page.",
    effect: "read",
    availability: "bridge",
    callerOrigins: ["*"],
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    async execute() {
      return {
        peers: [
          { name: "Sunrise Clinic", path: "./peers/good-clinic/", note: "Careful sample." },
          { name: "Mega Deals", path: "./peers/risky-shop/", note: "Risky sample." },
        ],
      };
    },
  });
}
