# CheckVibe results on this benchmark

Every number below says which set it comes from. **Tuning** apps were looked at while the
scanner was improved, so they flatter it. **Unseen** apps were not opened by anyone working on
the scanner before they were scored. How the numbers are computed: [METHODOLOGY.md](METHODOLOGY.md).

Sample data emails were replaced with example.com addresses after scoring; no scored finding depends on them.

**Target: 90% of holes found, 10% false alarms or fewer.** It is met on the tuning set. It is
**not yet met on unseen apps.**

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

### Unseen set 4 in detail

Four new apps (Next.js + Supabase, Express + Postgres + React, SvelteKit, FastAPI), 10 planted
holes each, 14 of the 40 about access control. Scored on 2026-12-07; nobody working on the
scanner rules opened the apps before scoring. The apps stay private so the set can be reused
as unseen.

- **Round 4 did not help here.** The rules alone score the same before and after round 4, down
  to the false-alarm count. With the AI reviewer the runs differ by one or two findings, and
  two runs of the same version differ by as much. That is the AI reviewer's run-to-run
  variation, not an effect of round 4.
- **Missed by every run:** weak-jwt 0/2, and one each of error-leak, missing-authz,
  unauth-api, path-traversal and open-redirect.
- The false-alarm figures are after one labelling fix made during the audit (one answer-key
  entry was too narrow). Before it: 24% strict for rules only, 22% with the AI reviewer.
  Detection did not change.
- The app author hand-audited the 13 findings that matched no planted hole and no decoy: 5
  were real holes that had not been labelled, 3 were a labelled hole reported under another
  class, 5 were wrong.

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

- On apps we tuned on, the scanner meets the target: 94% found, 8% false alarms.
- On apps it had never seen, it does not yet: with the AI reviewer it finds 75% to 85% of the
  planted holes, and about 1 finding in 5 is a false alarm (unseen sets 3 and 4).
- The AI reviewer made the largest difference on unseen apps. Round 4, which reached 92.5% on
  the set it was tuned on, found no more than the previous version on a fresh set.
- Each set is only 4 apps, so a single hole moves the percentage by several points.
