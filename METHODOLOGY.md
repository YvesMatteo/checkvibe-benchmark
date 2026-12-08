# Methodology

## How the apps are built

Each app is a small but realistic web app (a note app, an invoicing tool, a podcast host) in a
stack vibe coders use: Next.js, SvelteKit, Nuxt, Express, Hono, Flask, FastAPI, Django, often
with Supabase. Into each we planted security holes of the kinds these apps really ship with:
open database tables, IDs anyone can change, keys in the browser bundle, missing sign-in checks,
injection.

Each app also has **safe look-alikes (decoys)**: code that looks like a hole but is not. For
example a Supabase anon key in the browser (public by design), a raw SQL query that is properly
parameterised, or an admin route that does check the role. A scanner that flags a decoy gets a
false alarm.

The answer key is `expected.json`: every hole and decoy with its class, where it is (file path,
URL), a description and a proof. App code was never changed to suit a scanner. Labelling fixes
(a wrong class, a missing `where` string) are recorded where they happened.

Every app has two forms of the same code: `src/` (the repository, for source scanners) and
`live/server.mjs` (a local server that behaves like the deployed app, for URL scanners).

## What counts as found

A hole counts as found when the scanner reports an open finding, not marked info, of the right
**class** at the right **place** (one of the hole's `where` strings occurs in the finding's
file, URL or text), on a surface where the hole can be seen. Each hole counts once, however
many findings match it. The scanner can see three surfaces:

- **live**: the running app, signed out;
- **live-auth**: the running app, signed in as test users;
- **repo**: the source code.

A hole the scanner had no way to observe is "not measured", not missed. Example: a hole that
needs a signed-in session, when the scan was signed out.

## How the false-alarm rate is computed

Each open, non-info finding gets one verdict: it matches a hole (true), a decoy (false alarm),
an "accepted" minor issue (left out of both counts), or nothing (false alarm, "unexplained").

- **Strict rate** = false alarms / (true findings + false alarms), over every finding. This is
  the headline.
- **"Needs attention" rate**: the same, over only the findings the product lists first. The rest
  sits in a secondary review list. Scanners without such a split report the same number twice.

Unexplained findings can be real holes we did not plant. For the unseen set 3 run, the app
author audited them by hand, and labels were fixed only where the audit showed a labelling
mistake (the before and after numbers are both in RESULTS.md).

## Tuned versus unseen, and why it matters

- **Tuning set**: apps we looked at, finding by finding, while improving the scanner. A scanner
  can learn the test, so tuning numbers are an upper bound.
- **Unseen sets**: apps not opened by anyone working on the scanner before scoring. Their numbers are the honest estimate of what a new user's app gets.
- An unseen set is scored **once**, at the end of a round, as **totals only** (no per-hole
  results), so nothing from it leaks into the scanner. After that it may be used for tuning,
  and from then on it is a tuning set. Unseen set 1 is part of the tuning set today. Unseen
  set 2 was scored more than once, so it no longer counts as unseen for new work.
- Unseen set 3 was scored once, on 2026-12-07.
- Unseen set 4 is private. It was scored on 2026-12-07 and 2026-12-08 on several scanner
  versions and AI reviewer models, with one answer key and no tuning in between. Some
  configurations were run twice to show the AI reviewer's run-to-run variation. Because it has
  been scored many times, it is a weaker unseen set than one scored once.

## Live probes are read-only

The live scan sends only requests that do not change data. A hole that can only be shown with a
write (for example a form that runs a shell command on upload) is not measured on the live
surfaces; it is still measured on the source.

## Known limits

- **We wrote the apps ourselves.** We know what scanners look for, and that can shape the holes
  we plant. The decoys and the unseen sets reduce this bias; they do not remove it.
- **Small sets.** Each unseen set is 4 apps and about 40 holes. A single hole moves a
  percentage by several points.
- **Dependency advisories are out of scope.** Known-vulnerable package versions are not planted
  or scored.
- **The apps are emulations.** `live/server.mjs` mimics the deployed app over plain HTTP on
  loopback: no TLS, no CDN, no real DNS. Scanners that need real internet infrastructure
  (certificates, DNS records) cannot be tested here.
- **Published apps are no longer unseen.** Once this folder is public, any scanner (ours
  included) can be tuned on every app in it. Future unseen numbers need new, unpublished apps.
- **Real-world cases are scored at file level**, which makes a lucky hit in a large file easier.

## Re-run the scoring on your own scanner

1. Pick an app and start it (see `apps/README.md`):
   `node apps/materialize.mjs --app-dir apps/<app> --out /tmp/bench`, then
   `PORT=3000 node live/server.mjs` inside `/tmp/bench/<app>/app`.
2. Run your scanner against `http://127.0.0.1:3000` and/or the source at
   `/tmp/bench/_repos/<app>`. Keep its network to loopback.
3. Convert its output to the findings format in `scoring/README.md` (a SARIF adapter is
   included), saved as `<app>.json`.
4. Score: `node scoring/score.mjs --apps apps --findings-dir <your folder> --surfaces repo,live`.
   Use `--only sealed3-` to score one set and `--aggregate-only` for totals only.

For a fair comparison with RESULTS.md, report each set separately, say which surfaces your
scanner covered, and score an unseen set once.
