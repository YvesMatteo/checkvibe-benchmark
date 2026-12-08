# CheckVibe results on this benchmark

Every number below says which set it comes from. **Tuning** apps were looked at while the
scanner was improved, so they flatter it. **Unseen** apps were not opened by anyone working on
the scanner before they were scored. How the numbers are computed: [METHODOLOGY.md](METHODOLOGY.md).

Sample data emails were replaced with example.com addresses after scoring; no scored finding depends on them.

**Target: 90% of holes found, 10% false alarms or fewer.** It is met on the tuning set. It is
**not met on unseen apps.**

## Planted-hole apps

| set | scanner version | holes found | false alarms (strict) | false alarms ("needs attention" list) |
|---|---|---|---|---|
| Before any work: 4 apps, 30 holes | starting scanner | 50% | 56% | not measured |
| Tuning set: 10 apps, 88 holes | round 3 | 94% (83/88) | 8% (14 of 166) | 1% |
| Unseen set 1: 4 apps, 38 holes | round 2 | 58% (22/38) | 28% | not reported |
| Unseen set 2: 4 apps, 42 holes | rules at round 3 | 62% (26/42) | 25% (15 of 60) | not reported |
| Unseen set 3: 4 apps, 40 holes | production, rules only | 72.5% (29/40) | 21% (16 of 76) | not reported |
| Unseen set 3: 4 apps, 40 holes | production, rules + AI reviewer as shown to a Pro customer | 85% (34/40) | 19% (16 of 84) | 13% (8 of 61) |
| Same set, tuned on for round 4 (not an unseen result) | round 4, rules only | 80% (32/40) | 11% (8 of 71) | 2% (1 of 48) |
| Same set, tuned on for round 4 (not an unseen result) | round 4, rules + AI reviewer as shown to a Pro customer | 92.5% (37/40) | 11% (9 of 81) | 3% (2 of 58) |
| Unseen set 4: 4 apps, 40 holes (private) | before round 4, rules only | 60% (24/40) | 21% (13 of 63) | 22% (9 of 41) |
| Unseen set 4 | before round 4, rules + AI reviewer as shown to a Pro customer | 78% (31/40) | 19% (15 of 79) | 19% (11 of 57) |
| Unseen set 4 | round 4, rules only | 60% (24/40) | 21% (13 of 63) | 22% (9 of 41) |
| Unseen set 4 | round 4, rules + AI reviewer, run 1 | 75% (30/40) | 17% (13 of 76) | 17% (9 of 54) |
| Unseen set 4 | round 4, rules + AI reviewer, run 2 | 75% (30/40) | 20% (15 of 76) | 21% (11 of 53) |
| Unseen set 4 | round 5, rules only | 60% (24/40) | 21% (13 of 63) | not reported |
| Unseen set 4 | round 6 (not adopted), rules only | 60% (24/40) | 21% (13 of 63) | not reported |

All unseen set 4 rows count a hole as found if any surface finds it: the source scan, the live
scan signed out, or the live scan signed in as two test users.

### Unseen set 4 in detail

Four new apps (Next.js + Supabase, Express + Postgres + React, SvelteKit, FastAPI), 10 planted
holes each, 14 of the 40 about access control. First scored on 2026-12-07; nobody working on the
scanner rules opened the apps before scoring. The apps stay private. By now the set has been
scored many times (2026-12-07 and 2026-12-08), always with one answer key and no tuning in
between.

- **Round 4 did not help here.** The rules alone score the same before and after round 4, down
  to the false-alarm count. With the AI reviewer the runs differ by one or two findings, and
  two runs of the same version differ by as much. That is the AI reviewer's run-to-run
  variation, not an effect of round 4.
- **Round 5 (2026-12-08) did not change it either.** Round 5 removed six noisy third-party
  rules, capped two more and added no new detection. The rules alone still score 60% (24/40)
  with 21% false alarms (13 of 63).
- **Round 6 (2026-12-08) did not change it either.** It fed the API routes found in the source
  code (route files and router mounts across several frameworks) into the live two-user access
  check as extra read-only GET requests, filling route ids only with ids the two users were
  shown, never guessed. On sets already seen it added one hole on the tuning set and one on
  set 2. On set 4 it was active and the score was identical to the run without it, down to
  every count: 60% (24/40), 13 of 63 false alarms. It was not adopted. The misses come from
  how the check collects ids and judges answers, not from routes it never saw.
- **Per surface, rules only:** the source scan alone finds 15 of 40; the signed-out live scan
  13 of the 22 holes it can reach; the signed-in two-user check 15 of the 34 it can reach.
  Without the two-user check (no test users set up), rules alone find 23 of 40 (12 of 56 false
  alarms) and rules + AI reviewer (Pro) 31 of 40 (14 of 72), the same 31 as with it.
- **Missed by every run of the earlier versions:** weak-jwt 0/2, and one each of error-leak,
  missing-authz, unauth-api, path-traversal and open-redirect.
- **Missed by every AI reviewer model configuration below:** one error-leak, one open-redirect,
  one path-traversal and one weak-jwt hole.
- The false-alarm figures are after one labelling fix made during the audit (one answer-key
  entry was too narrow). Before it: 24% strict for rules only, 22% with the AI reviewer.
  Detection did not change.
- The app author hand-audited the 13 findings that matched no planted hole and no decoy: 5
  were real holes that had not been labelled, 3 were a labelled hole reported under another
  class, 5 were wrong.

### Unseen set 4: AI reviewer model comparison

Scored on 2026-12-07 and 2026-12-08. "High only" means only the AI reviewer's high-confidence
findings are shown, which is what the product does. Holes found are out of 40.

| configuration | holes found | false alarms (strict) |
|---|---|---|
| Rules only | 60% (24/40) | 21% (13 of 63) |
| Rules + Haiku reviewer, high only (the production setup) | 78% (31/40) | 19% (15 of 79) |
| Rules + Sonnet reviewer, high only, run 1 | 83% (33/40) | 18% (15 of 82) |
| Rules + Sonnet reviewer, high only, run 2 | 80% (32/40) | 19% (15 of 81) |
| Rules + Opus reviewer, high only | 75% (30/40) | 21% (16 of 78) |
| Rules + Sonnet reviewer, high and medium shown, run 1 | 90% (36/40) | 24% (23 of 96) |
| Rules + Sonnet reviewer, high and medium shown, run 2 | 90% (36/40) | 22% (20 of 92) |
| Rules + Opus reviewer, high and medium shown | 90% (36/40) | 21% (19 of 91) |
| Rules + Sonnet reviewer, medium shown only for five access-control classes, run 1 | 85% (34/40) | not reported |
| Rules + Sonnet reviewer, medium shown only for five access-control classes, run 2 | 83% (33/40) | not reported |
| Rules + Opus reviewer, medium shown only for five access-control classes | 83% (33/40) | not reported |

A stronger model was not adopted. The production setup stays on Haiku with high-confidence
findings only. Showing medium-confidence findings reached 90% but raised false alarms to 21% to
24%, and two runs of one setup can differ by a hole.

### A rejected change

A looser acceptance rule for the AI triage filter looked excellent on the sets we had already
seen: 96% found (79 of 82 holes) and 10% false alarms (16 of 153 findings). On unseen set 4 it
touched 9 findings and removed 6 of them that were true. It was not shipped. Numbers from
tuned apps did not carry over to unseen ones.

### Unseen set 3 in detail

Scored once, on 2026-12-07, with the production setup. "Rules + AI reviewer as shown to a Pro
customer" means the rule-based scanner plus the AI code reviewer's high-confidence findings only
(the product hides the rest).

Per class, rules + AI reviewer:

| result | classes |
|---|---|
| 100% found | client-secret, hardcoded-secret, insecure-cookie, mass-assignment, missing-authz (3/3), missing-rls, open-cors, open-redirect, path-traversal, public-bucket, service-key-exposed, sqli, ssrf, weak-jwt, weak-rls-policy, xss |
| partly found | idor 3/4, unauth-api 1/2 |
| not found | command-injection 0/1, csrf 0/1, debug-mode 0/1, error-leak 0/1 |

Two notes on this run:

- The false-alarm figures are after two labelling fixes made during the audit of this run.
  Before the fixes: 22.4% strict, 16.4% in the "needs attention" list. Detection did not change.
- The app author hand-audited the findings that matched no planted hole and no decoy.

## Real published vulnerabilities (GitHub advisories)

Source scan only. File-level matching (see [real-world/README.md](real-world/README.md)).

| set | what ran | found |
|---|---|---|
| Tuning half (28 cases) | rules + AI reviewer | 8 of 28 |
| Tuning half (28 cases) | rules alone | 5 of 28 |
| Unseen half (26 cases) | rules alone | 6 of 26 |
| Unseen half (26 cases) | AI reviewer alone | 6 of 26 |

Most of these bugs need knowledge across files (authorization models, ORM filters, template
escaping). Detection here is low.

## Plain reading

- On apps we tuned on, the scanner meets the target: 94% found (83 of 88), 8% false alarms
  (14 of 166).
- On apps it had never seen, it does not: with the production setup it finds 78% to 85% of the
  planted holes (31 of 40 on set 4, 34 of 40 on set 3), and about 1 finding in 5 is a false
  alarm.
- 90% found (36 of 40) was reached on unseen set 4 only with a stronger AI model and
  medium-confidence findings shown, at 21% to 24% false alarms (19 of 91 to 23 of 96).
- More rules stopped paying off on unseen apps. Round 4, which reached 92.5% on the set it was
  tuned on, round 5 and round 6 did not change the set 4 score.
- About half of the misses are access-control holes that pattern rules cannot see. Live,
  read-only access-control checks driven by the routes in the source code were tried in round
  6 and brought no gain on unseen apps. With the current approaches the gains have stopped; a
  further step would need a fresh unseen set to be measured honestly.
- Each set is only 4 apps, so a single hole moves the percentage by several points.
