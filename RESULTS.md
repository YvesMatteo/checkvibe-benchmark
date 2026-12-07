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
- On apps it had never seen, it does not yet: the best unseen result is 85% found with 19%
  false alarms (unseen set 3, rules + AI reviewer).
- Each new unseen set was scored with a newer scanner and scored higher than the one before.
  Each set is only 4 apps, so a single hole moves the percentage by several points.
