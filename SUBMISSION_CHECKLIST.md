# Baqi kaam — Open Agentic Web, 11 Jan 2027 tak

Deadline: **Monday 11 Jan 2027, 21:00 PKT** (16:00 UTC). Andar ka target:
**Sunday 10 Jan raat submit**, 11 Jan sirf fix/verify ke liye. Schedule build
window 3–10 Jan hai; us se pehle teen aur deadlines hain, is liye ye kaam
January mein hi hoga.

## 18 Dec 2026 ko final ho gaya (saboot ke saath)

- [x] Trust checker core: consent card, 14 checks (network structure,
      bounded execution, deny list, dono files mein credential scan samet),
      score/verdict, report copy/download
- [x] Ask-peer: BYOK settings (key memory-only), single-turn peer sawal,
      key sirf router ko — mock router test se sabit
- [x] Capability files: agent-manifest.json, peerproof.network.json,
      links.json; dono sample peers mukammal (manifest, network, links,
      actions, page)
- [x] Tests: 21/21 pass (`npm test`), sample peers HTTP par asal checker se
      parhe gaye, saari site files local server par 200
- [x] README final, DEVPOST_DRAFT.md, DEMO_VIDEO_PLAN.md (script + Roman
      Urdu notes), SIGNUP.md

## 3 Jan (Sunday) — shuruaat

- [x] Devpost join ho gaya 18 Dec 2026 ko, existing notex account, solo
- [ ] Official repo (cognizant-ai-labs/agentic-web) ka latest version check;
      spec ya runtime badla ho to SPEC_JSON.md / SPEC_RUNTIME.md aur
      capability files update
- [ ] Official validation script chalao; jo fail ho wohi asal kaam hai

## 4–7 Jan — runtime integration (sab se bara baqi kaam)

- [ ] Official browser runtime adapt (unchanged, Apache-2.0 attribution),
      site actions joro, bridge file samet
- [ ] peerproof network browser mein chale: delegation, streaming, BYOK
      settings runtime ke andar, consent card peer contact se pehle
- [ ] Section 6 interoperability checks ek ek karke: two-agent network
      HTTPS par, internal agent + grounded capability call, consent ke baad
      doosri origin ka named network locally run, key peer ko na mile,
      private context peer par absent, invalid network/cycle/over-budget/
      denied origin visible error ke saath ruken
- [ ] Asal bahar ki kam az kam ek agentic site par trust check (CORS mile
      to); na mile to wajah submission mein saaf likho
- [ ] Live router key test: asal key se ask-peer jawab, CORS/model masla ho
      to hal ya honest limitation update
- [ ] Mobile par test (phone hi asal device hai), slow network par bhi core
      report aaye

## 8–9 Jan (Friday–Saturday) — deploy

- [ ] GitHub Pages par public HTTPS deploy, repo public, license/README saaf
- [ ] Cross-origin fetch test: doosri origin se manifest + network parhe
      jayen (CORS), asal mein verify karke
- [ ] Site bina key ke khule aur trust report de; key ke saath agent chat +
      peer call chale
- [ ] Koi secret/key repo ya site files mein nahi — scan karke confirm
- [ ] deployment.self_contained_runtime tab hi true karna jab runtime asal
      mein integrated ho

## 9–10 Jan (Saturday–Sunday) — submission material

- [ ] Screenshots: home, consent card, Mega Deals caution report, Sunrise
      Clinic connect report, ask-peer jawab (1+ lazmi, 4–5 behtar)
- [ ] DEVPOST_DRAFT.md ko January ki asal haalat se update karo (live URL,
      runtime, jo verify hua sirf wohi claim)
- [ ] Demo video user ki apni awaaz mein record (DEMO_VIDEO_PLAN.md script),
      2:00 se kam, YouTube public, link khol kar verify
- [ ] Otari use kiya ho to account email + ek asal problem/feedback line
- [ ] Devpost form ke saare fields bhar kar draft save, phir dobara parho

## 10 Jan raat — submit; 11 Jan — verify

- [ ] 10 Jan raat submit; confirmation screen ka screenshot rakho
- [ ] 11 Jan 21:00 PKT se pehle site + video + saare links live check

## Submit ke baad

- [ ] Site judging khatam hone tak (18 Jan Pacific) aur us ke ek hafta baad
      tak zinda rakho, free accessible
- [ ] ~19 Jan result; jeet ho to winner forms foran (payment forms ke baad
      60 din tak)
- [ ] Email par nazar: Devpost/organizer ki koi mail miss na ho
