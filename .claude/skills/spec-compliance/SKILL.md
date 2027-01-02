---
name: spec-compliance
description: Check the changes of one Joinly pull request against the specifications, user stories and ADRs, and report deviations. Use this when asked whether a pull request complies with the documentation, typically before it is merged into main.
metadata:
  short-description: Check PR compliance with specs and ADRs
---

# Joinly specification and ADR compliance

Use this skill to compare the changes of one pull request with the documented requirements and decisions. This is a read-only review: do not change code or documentation, and do not create issues or comments unless the user asks.

## 1. Collect the changes

- Take the pull request number from the request. If none is given, use the most recent pull request merged into `main`.
- Run `git fetch origin`, then find the merge commit: `git log origin/main --merges --oneline --grep="pull request #<number> "`.
- Read the diff with `git diff <merge>^1 <merge>`. Skip lock files and generated files.
- If there is no merge commit (squash, rebase or unmerged pull request), ask the user for the commit range.

## 2. Find the applicable documentation

Read the documents as they were in the pull request (`git show <merge>:<path>`), so later changes do not affect the result:

- `docs/specs/*/spec.md` for features the changes touch, with `plan.md` in the same folder to clarify intent;
- the related stories and acceptance criteria in `docs/05-uporabniske-zgodbe.md`;
- ADRs in `docs/adr/` that cover the changed area; go through all titles and skip those with status `zavrnjeno` or `nadomeščeno z ...`;
- `docs/02-funkcionalnosti-in-obseg.md` and `docs/03-podatkovni-model.md` when scope or data is affected.

## 3. Compare

- Check each applicable requirement and decision against the code, reading surrounding code at the merge commit, not only the diff.
- Report a deviation only when you can point to both the code and the requirement or ADR it contradicts. Do not report style, general bugs or personal preferences.
- If documentation is missing, unclear or contradictory, mark the item `Ni mogoče presoditi` and say what is missing. Do not guess the intent.
- Mark deviations that existed before the pull request as `obstoječe`.
- Before reporting, re-read the cited code and text to confirm every finding.

## 4. Report

Answer in Slovenian with this structure, and keep it short:

```markdown
## Skladnost PR #<number>

**Povzetek:** <2–3 sentences: what changed, what it was checked against, the result>

**Pregledano:** <specifications, stories and ADRs>

### Odstopanja
1. **<title>**
   - Mesto v kodi: `<file>:<line>`
   - Zahteva/ADR: <document, criterion or section>
   - Odstopanje: <what differs>
   - Predlagani popravek: <specific change>

### Ni mogoče presoditi
- <code or topic>: <what is missing or unclear in which document>
```

Write `Ni.` under a section without items.
