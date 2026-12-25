# Concept final — PeerProof

## Ek line

PeerProof browser mein hi kisi bhi agentic website ko check karke batata hai ke us ke
agent par bharosa karke connect karna safe hai ya nahi — wajah ke saath, phir consent
ke baad asal peer call bhi karwa deta hai.

## Problem (asal audience)

Agentic web mein har site apna agent publish karegi. User ka agent jab kisi ajnabi site
ke agent ko call karta hai to sawal ye hai: ye agent hai kaun, kya kar sakta hai, kya ye
meri key/data le jayega, kya ye bina poochhe write/irreversible action karega?
Aaj is ka koi aasan, insaan ke parhne layak jawab nahi. NANDA discovery/identity/trust
par kaam kar raha hai — PeerProof usi khaali jagah ka chhota, chalta hua tool hai.

## Kaise kaam karta hai

1. User peer site ka URL deta hai (ya sample peers mein se chunta hai).
2. Consent card: kis origin se, kya fetch hoga — user approve kare tab hi contact.
3. Browser `agent-manifest.json` fetch karta hai, network entry chunta hai,
   phir network `.json` fetch karke validate karta hai. Koi server nahi.
4. Deterministic trust checks (LLM ke baghair, is liye bina key ke bhi chalta hai):
   spec conformance, front agent + schema, instructions ki wazahat, peer policy
   (closed/open, allowed_peers), BYOK/key safety (manifest mein key to nahi),
   write actions aur confirmation ka zikr, private-context (sly_data) deny-by-default,
   HTTPS/CORS, risky instruction phrases (masalan "silently", "send the key").
5. Report: score, har check pass/warn/fail + wajah, verdict Connect / Caution / Do not connect.
6. User chahe to "Ask this peer" — consent ke baad peer ka front agent caller ke browser
   mein, caller ki apni key par chalta hai; peer ko key kabhi nahi milti.
7. PeerProof khud bhi ek agentic website hai: doosre agents is ke `peerproof` network ko
   call karke `check_agent_site` capability istemal kar sakte hain. Yani tool khud usi
   web ka hissa hai jisay ye check karta hai.

## Agent network (hamari site)

- `peerproof_guide` (front agent): user se baat, report samjhata hai, agla qadam tajweez karta hai.
- `discovery_specialist`: peer manifest/network dhoondhne aur pehchanne ka kaam.
- `risk_specialist`: checks ke nataij ko risk ki zuban mein badalta hai, kya missing hai batata hai.
- Site actions (deterministic, page ke andar): `check_agent_site`, `get_trust_report`,
  `list_sample_peers`. LLM facts inhi actions se lega, khud se score invent nahi karega.

## Sample peers (demo ke liye bundled)

- `peers/good-clinic/` — saaf manifest, closed peer policy, confirmation wali write action,
  grounding instructions. Verdict: Connect.
- `peers/risky-shop/` — open peer policy, vague instructions, bina confirmation order,
  risky phrases. Verdict: Caution / Do not connect.
Contrast hi demo hai: ek hi tool, do sites, do mukhtalif faislay — wajah screen par.

## Judging criteria mapping

- Technological Implementation: spec ke teeno tenets — portable JSON network, browser
  execution, pluggable inference (BYOK). Peer loading consent + key isolation ke saath.
- Design: ek saaf flow (URL do, report lo, connect karo), mobile-first, bina key ke bhi
  core value milti hai taake judge pehle minute mein kuch dekh sake.
- Potential Impact: har agentic site ko trust check chahiye; ye community tool hai,
  doosre agents isay call kar sakte hain. Submission mein tool alag se describe/link karna hai.
- Quality of Idea: Devpost ki apni line "tool that helps agents find or trust each other"
  ka seedha, chalta hua jawab — sirf ek aur chatbot nahi.

## Scope ki hadd (Jan build)

Lazmi: conforming manifest+network+links, official runtime adapt, BYOK settings,
consent card, peer call (kam az kam bundled peers + ek asal bahar ki site agar CORS de),
trust report UI, screenshots, video.
Nahi karna: apna registry/server, accounts, payments, coded-tool bundles, A2A card
(optional hai, waqt bacha to). Chhota aur mukammal, bara aur adhoora nahi.
