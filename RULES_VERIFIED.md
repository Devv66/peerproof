# Rules — verified 18 Dec 2026

Sources: cognizant-agenticweb.devpost.com, usi ke /rules page, office-hour Q&A update
(24 Nov 2026), aur github.com/cognizant-ai-labs/agentic-web (MVP spec Profile 0.3,
18 Nov 2026). Repo actively evolve ho raha hai — build shuru karne se pehle dobara pull/check.

## Dates

- Submission period: 11 Nov 2026 – 11 Jan 2027, 08:00 Pacific = 16:00 UTC = **21:00 PKT**
- Judging: 11 Jan – 18 Jan 2027 (17:00 Pacific tak site free accessible rehni chahiye;
  office hour: ek hafta aur, winners Davos mein announce ho sakte hain — site zinda rakho)
- Winners: ~19 Jan 2027
- Submission deadline tak kabhi bhi edit ho sakti hai; multiple submissions allowed hain
  (har ek unique/substantially different ho)

## Prizes

- 1st $5,000 + $1,500 Otari credit, 2nd $3,000 + $750, 3rd $2,000 + $500, employee prize alag.
  Sirf 3 asal winners — schedule mein ye pehle se note hai.
- Payment: schedule ke mutabiq bank/electronic, forms ke 60 din andar (winner forms foran bharna).

## Eligibility

- Age of majority (18+) individuals, teams, organizations. Pakistan excluded list mein NAHI hai
  (excluded: Brazil, Quebec, Russia, Crimea, Cuba, Iran, North Korea, sanctioned countries).
- Project naya ho, ya submission period shuru hone ke baad significantly updated ho.
- Saara material English mein, ya English translation ke saath.
- AI coding assistants allowed hain (office hour mein saaf kaha gaya).

## Kya banana / submit karna hai

Public agentic website (standard open web tech, spec-conforming) jismein ho:

1. Publicly accessible conforming `.json` file — agent network + capabilities describe kare
2. `runtime` file — agent network browser mein chalaye
3. Interface — users/agents network se interact kar saken
4. Optional: LLM + keys configure karne ka interface (BYOK)
5. Agent network website se interact kare; doosri agentic sites se / un ke dwara call ho sake

Submission mein: site URL, text description, screenshots (1+), demo video.
Otari use karo to Otari account email + ek problem/feedback bhi dena hai.
Community ke liye banaye tools/services describe+link kar sakte ho (Potential Impact mein count).

Office hour ki ahem baat: sirf manifest + runtime.js + index.html kaafi NAHI —
agent network JSON lazmi hai, aur agents site par actions lein to actions ki definition bhi.
Stage 1 judging pass/fail hai: spec conformance (automated script invalid submissions filter karega).
Stage 2: Technological Implementation, Design (complete product, sirf PoC nahi),
Potential Impact, Quality of Idea (+ community contribution).

## Demo video

- 2 minute se kam, YouTube par public, browser mein project chalta dikhe.
- Devpost main page: "must include the Entrant explaining the Project (not AI generated)".
  Official rules: "should include the Entrant explaining". Office hour Q&A mein ek jagah
  voiceover tool ko theek kaha gaya — ye teeno mein takrao hai.
- **Faisla (sakht wala rule): user ki apni awaaz, AI narration bilkul nahi.** Risk lene ki
  koi wajah nahi. Script DEMO_VIDEO_PLAN.md mein hai.
- Third-party trademarks / copyrighted music nahi.

## Models aur keys (BYOK)

- Visitor apni LLM key laata hai, host LLM calls ka paisa nahi deta. Judges bhi apne tokens dein ge.
- Shared/server key mat lagao — rate limit judges ka test kharab karega.
- Chhote models par bhi chale to behtar; har agent simple, ek-do kaam.
- Otari credits pehle 100 participants ke liye thay aur khatam ho gaye (office hour);
  nayi round announce ho sakti hai. Design BYOK rakho, credit par depend na karo.

## Testing access

- Site judging period khatam hone tak free, bina restriction accessible rahe.
- Judges sirf description/images/video par bhi judge kar sakte hain — teeno mazboot rakho.
