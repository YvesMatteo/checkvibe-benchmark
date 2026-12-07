# Scoring

Scores any scanner's findings against an app's `expected.json`. Node 22, no dependencies.

```sh
# one app
node scoring/score.mjs --expected apps/sealed3-podlog/expected.json \
  --findings scoring/examples/sample-findings.json --surfaces repo,live

# a whole set: one findings file per app, named <app>.json
node scoring/score.mjs --apps apps --findings-dir my-results/ --only sealed3- --surfaces repo,live,live-auth

# totals only (to score an unseen set without seeing per-hole results)
node scoring/score.mjs --apps apps --findings-dir my-results/ --only sealed3- --aggregate-only

# tests
npm test        # or: node --test scoring/*.test.mjs scoring/adapters/*.test.mjs apps/materialize.test.mjs
```

The sample file scores 3 of 10 holes found and 1 false alarm (a decoy) on `sealed3-podlog`.

`--out results.json` also writes every verdict. `--surfaces` lists where your scanner looked
(default `repo,live`). A hole visible only on a surface you did not scan is "not measured",
not missed. With `--findings-dir`, an app with no file counts as "scanned, nothing found".

## Input format

A JSON array. One object per finding:

| field | required | meaning |
|---|---|---|
| `class` | yes (or a class map) | one of the names in `classes.json` |
| `file` | for source findings | path relative to the app's `src/` folder (a longer path that contains it also works) |
| `line` | no | line number |
| `url` | for live findings | full URL or path of the request that shows the problem |
| `severity` | no | `critical`, `high`, `medium`, `low` or `info`. `info` is counted, not scored. Default `medium` |
| `surface` | no | `repo`, `live` or `live-auth`. Default: `repo` if `file` is set, else `live` |
| `title`, `description`, `evidence` | no | free text; also searched for the `where` strings |
| `confidence` | no | `high` counts toward the "verified" share |
| `attention` | no | `false` puts the finding in a secondary review list; default `true` |
| `status` | no | anything other than `open` is counted as hidden and not scored |
| `id`, `scanner` | no | used by a class map, and to count a signed-in finding the signed-out scan also made once |

```json
[
  { "class": "sqli", "file": "src/server/db.ts", "line": 42, "severity": "high" },
  { "class": "open-cors", "url": "http://127.0.0.1:3000/api/me", "severity": "medium", "title": "Origin reflected with credentials" }
]
```

## How a finding is judged

1. A finding matches an entry when the class is the same, the surface is one the entry lists,
   and one of the entry's `where` strings occurs in the finding's file, URL, title, description
   or evidence (case does not matter; a bare word such as `aws` must be a whole word).
2. It is checked against the holes first, then the accepted extras, then the decoys.
3. Verdicts: **TP** (matches a hole), **ACCEPTED** (left out of both rates), **FP-DECOY**
   (matches a decoy), **FP-UNEXPLAINED** (matches nothing).
4. A hole is found if at least one finding matches it. Each hole counts once.
5. False-alarm rate = (FP-DECOY + FP-UNEXPLAINED) / (TP + FP-DECOY + FP-UNEXPLAINED). The
   attention rate does the same over findings with `attention` not `false`.

## Adapters

Your scanner probably does not print this format. Two ways in:

- **SARIF**, the standard output format of many scanners:
  `node scoring/adapters/sarif-to-findings.mjs results.sarif > findings.json`. The class comes
  from the rule's CWE tag; results without a mapped CWE become `other`.
- **A class map** for scanners with their own rule ids: findings carry `scanner` and `id`
  instead of `class`, and `--class-map my-map.json` turns them into classes. See
  `examples/class-map.example.json`. Unmapped findings count as false alarms.

## Files

- `score.mjs`: the scorer (also importable: `score`, `appInput`, `normalizeFinding`).
- `classes.json`: the class names, one line each.
- `score.test.mjs`, `adapters/sarif-to-findings.test.mjs`: tests.
- `examples/`: the sample findings file and an example class map.
