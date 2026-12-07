# Real published vulnerabilities

`cases.json` lists 60 vulnerabilities from the GitHub Advisory Database in open-source web apps
and backends (JavaScript/TypeScript and Python), each with a public fix commit. Split 30 tuning,
30 unseen, so each half has every class and both languages.

**This folder holds metadata and links only, no third-party code.** Per case: the advisory id
and URL, the repository, the vulnerable commit (the fix commit's first parent), the fix commit,
the class, the CWE, the language, the files the fix changed where the vulnerable code lives, and
the advisory title. To test a case, fetch the repository yourself at `vulnerableCommit` (for
example `git fetch --depth 1 origin <sha>`); its code stays under that project's own licence.
Advisory titles come from the GitHub Advisory Database (CC-BY 4.0).

## What counts as found

A case is found when the scanner reports, at `vulnerableCommit`, an open non-info finding of the
case's class in one of the case's `files`. File level, not line level: a finding of the right
class anywhere in the file counts, so big files make a lucky hit easier. Cases whose checkout
could not be fetched (over 400 MB) are left out: 2 tuning, 4 unseen, so the halves are 28 and 26.

The scorer in `../scoring` scores the planted-hole apps; it does not score these cases. The
file-level rule above is simple enough to apply with a short script over your findings.
