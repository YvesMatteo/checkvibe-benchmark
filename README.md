# CheckVibe scanner benchmark

> **Warning: the apps in `apps/` are deliberately vulnerable. Never deploy them or expose them
> to a network. Run them on 127.0.0.1 only, and keep your scanner's network to loopback.**

18 small web apps with planted security holes and safe look-alikes, an answer key for each, and
a scorer that works with any scanner's output. We built it to measure CheckVibe, and we publish
it so the numbers can be checked and other scanners can be measured the same way.

**Status (2026-12-07):** an improvement round ("round 4") was tuned on unseen set 3 after it
was scored, so that set now counts as a tuning set. Its unseen result is the "production" rows
below; the "round 4" row is a tuned result. A new private set (unseen set 4) was then scored:
round 4 found no more holes on it than the scanner before round 4. The set 4 apps are not in
this repository.

**Update (2026-12-08):** round 5 removed noisy rules and added no new detection; the set 4
score did not change. Stronger AI reviewer models were compared on set 4 (see
[RESULTS.md](RESULTS.md)); the production setup was not changed. Round 6 fed the API routes
found in the source code into the live two-user access check; on set 4 it found exactly the
same holes and was not adopted.

## Results (CheckVibe)

| set | holes found | false alarms |
|---|---|---|
| Before any work (4 apps, 30 holes) | 50% | 56% |
| Tuning set (10 apps, 88 holes, looked at while improving) | 94% (83/88) | 8% (14 of 166) |
| Unseen set 1 (4 apps, 38 holes), round 2 | 58% (22/38) | 28% |
| Unseen set 2 (4 apps, 42 holes), rules at round 3 | 62% (26/42) | 25% (15 of 60) |
| Unseen set 3 (4 apps, 40 holes), production, rules only | 72.5% (29/40) | 21% (16 of 76) |
| Unseen set 3 (4 apps, 40 holes), production, rules + AI reviewer (Pro) | 85% (34/40) | 19% (16 of 84) |
| Same set after round 4 was tuned on it, rules + AI reviewer (Pro) | 92.5% (37/40) | 11% (9 of 81) |
| Unseen set 4 (4 apps, 40 holes, private), rules only, all surfaces together | 60% (24/40) | 21% (13 of 63) |
| Unseen set 4 (4 apps, 40 holes, private), rules + AI reviewer (Pro) | 75% to 78% (30 or 31 of 40) | 17% to 20% (13 of 76 to 15 of 76) |
| Unseen set 4, round 5, rules only | 60% (24/40) | 21% (13 of 63) |
| Unseen set 4, round 6 (not adopted), rules only | 60% (24/40) | 21% (13 of 63) |
| Unseen set 4, rules + stronger AI model, medium-confidence findings shown (not in production) | 90% (36/40) | 21% to 24% (19 of 91 to 23 of 96) |

Target: 90% found, 10% false alarms. **Met on the tuning set, not met on unseen apps.** With
the production setup, unseen apps get 78% to 85% found (sets 4 and 3) and about 1 finding in 5
is a false alarm. 90% found on unseen apps took a stronger model and medium-confidence
findings, at 21% to 24% false alarms. More rules stopped paying off on unseen apps; about half
of the misses are access-control holes. Live, read-only access-control checks driven by the
routes in the source code were tried in round 6 and brought no gain on unseen apps. Rounds 4,
5 and 6 did not move the set 4 score; a further step would need a fresh unseen set to measure.
Details, per-class results and real published vulnerabilities: [RESULTS.md](RESULTS.md).
How it is measured: [METHODOLOGY.md](METHODOLOGY.md).

Sample data emails were replaced with example.com addresses after scoring; no scored finding depends on them.

## What is here

| folder | what |
|---|---|
| `apps/` | the 18 apps: source (`src/`), a local server that behaves like the deployed app (`live/`), and the answer key (`expected.json`) |
| `scoring/` | the scorer, the class list, an input format any scanner can produce, a SARIF adapter, tests |
| `real-world/` | 60 published vulnerabilities (GitHub advisories): links and commit ids only, no third-party code |

## Run an app

Needs Node 22 and Git.

```sh
node apps/materialize.mjs --app-dir apps/sealed3-podlog --out /tmp/bench
cd /tmp/bench/sealed3-podlog/app && PORT=3000 node live/server.mjs
# live app: http://127.0.0.1:3000    source: /tmp/bench/_repos/sealed3-podlog
```

`materialize.mjs` swaps the visibly fake placeholders (`__BENCH_SECRET_STRIPE_LIVE__`) for fake
values in the real format, in a scratch copy only. More in [apps/README.md](apps/README.md).

## Score a scanner

Convert your scanner's output to a JSON list of findings (`class`, `file`, `line`, `url`,
`severity`), then:

```sh
node scoring/score.mjs --expected apps/sealed3-podlog/expected.json \
  --findings scoring/examples/sample-findings.json --surfaces repo,live
```

The sample scores 3 of 10 holes found and 1 false alarm. For a whole set, put one file per app
in a folder and run `node scoring/score.mjs --apps apps --findings-dir <folder> --only sealed3-`.
Format, matching rules and the SARIF adapter: [scoring/README.md](scoring/README.md).

Tests: `npm test`.

## Licence

MIT, see [LICENSE](LICENSE).

The real-world cases point to open-source projects under their own licences; no code from them
is included. Advisory titles come from the GitHub Advisory Database (CC-BY 4.0).
