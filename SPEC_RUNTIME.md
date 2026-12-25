# Browser runtime — spec notes aur faisla

## Spec kya maangti hai (MVP Profile 0.3, section 3.1 + 5 + 6)

Conforming runtime normal web page se chale, published graph JavaScript mein execute kare:

- Parse + validate: malformed network, duplicate/missing agent references, invalid front
  agent, unsupported executable definitions — model call se pehle reject.
- Agent loop: streaming, tool calls, agent-to-agent delegation, error propagation,
  bounded conversation history.
- Grounded capabilities: MCP baseline; third-party MCP se pehle user approval.
  Same-site registered actions: name, purpose, JSON Schema, effect (read/write/irreversible),
  handler. Write/irreversible se pehle destination + arguments user ko dikha kar confirm.
- Peer loading: consent ke baad peer ka manifest + network fetch, validate, caller ke
  browser mein caller ki key/router par run. Peer ko key kabhi nahi, peer router nahi badal sakta.
- Private context deny-by-default; sirf naam se allowed fields aage jayen.
- Bounded execution: depth, invocations, remote calls, concurrency, time — finite limits.
  Cycle/over-budget/denied origin par visible error, fail closed.
- Outcome imaandari se: HTTP response aur verified business outcome alag cheezein hain;
  write ke baad timeout = unknown outcome, khud se retry nahi.
- BYOK key sirf chune hue router ko jaye; URL/manifest/prompt/trace/peer request mein kabhi nahi.
  Stored profile user delete kar sake.
- Observable execution: router, contacted origins, agent/tool calls, consent decisions,
  errors, receipts — secrets ke baghair.

Section 6 interoperability checks (demo/submission mein yehi dikhana hai): two-agent network
+ manifest HTTPS par, browser mein run (default + BYOK), internal agent + ek grounded
capability call, consent ke baad doosri origin ka exact named network locally run,
key peer ko na mile, private context peer par absent, invalid network/cycle/over-budget/
denied origin visible error ke saath ruken.

## Faisla: apna runtime nahi likhna

Office hour saaf kehta hai runtime ek example implementation hai, apna likh sakte ho
"(a big job)". Hamara waqt 3–10 Jan hai aur teen aur deadlines us se pehle hain —
apna conforming runtime likhna ghalat risk hai, Stage 1 automated filter fail ho sakta hai.

Plan: official repo `skills/agentify-website/runtime/` ko unchanged adapt/copy karke
(Apache-2.0 license, attribution rakho), apni site, actions, network aur design us ke
gird banao. README ka agentify flow yehi kehta hai. Build shuru karte waqt repo ka
latest version lena hai aur validation script chalana hai.

Note (18 Dec): is tayyari ke dauran repo sirf parha gaya hai, runtime copy nahi kiya gaya.
Jan build mein fresh official source se lena hai.

## Abhi skeleton mein kya hai

`site/runtime/trust-runtime.js` — hamara apna deterministic checker (manifest/network
fetch + validate + trust score). Ye LLM agent runtime NAHI hai aur conformance ka dawa
nahi karta; ye PeerProof ki asal product logic hai jo final runtime ke site actions
ke peeche chalegi, aur bina key ke demo deti hai. Naam is liye alag rakha hai taake
koi confusion na ho.
