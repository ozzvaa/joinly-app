---
name: adr-syntax
description: Write and review Architecture Decision Records (ADR) for the Joinly repository using its ADR template and conventions.
metadata:
  short-description: Write Joinly ADRs
---

# Joinly ADR writing

Use this skill when creating or revising an Architecture Decision Record (ADR) in the Joinly repository.

## Source of truth

Before drafting, read `docs/adr/adr-template.md` and follow its headings, order, metadata, placeholders, and list style. Keep each ADR in `docs/adr/` and use the next available four-digit sequence in its filename, followed by a concise kebab-case title (for example, `0009-izbira-podatkovne-baze.md`). Inspect existing ADRs for numbering and local wording conventions. Do not edit an existing accepted ADR to record a new decision; create a new record and link it through the template's `nadomeščeno z` status when appropriate.

## Required structure

Preserve the template structure:

1. YAML front matter with `status` and `datum` (`DD-MM-LLLL`). Use one of the template statuses: `predlagano`, `sprejeto`, `zavrnjeno`, or `nadomeščeno z 0001-....md`.
2. A short decision title as the H1.
3. `## Kontekst in problem`: explain the situation and problem in two or three sentences; a question is acceptable.
4. `## Obravnavane možnosti`: list the realistic options considered, using the template's `*` bullets.
5. `## Odločitev`: state the selected option and why it fits Joinly, including why the alternatives were not chosen.
6. `### Posledice`: list meaningful positive and negative consequences using `*` bullets. Be candid about tradeoffs.

Keep the headings and their order exactly as in the template. Do not add sections unless the user asks or a clear project need requires it; if adding one, retain all template sections.

## Writing conventions

- Write the ADR in Slovenian, matching repository documentation and the template.
- Be concise, specific, and durable: capture the context at decision time, alternatives, rationale, and consequences rather than implementation chronology.
- Distinguish facts from assumptions. Include relevant constraints and project context so a future reader can understand the decision without the chat.
- Describe options fairly and compare them against the same criteria. Avoid pretending rejected options have no benefits.
- Consequences should cover operational or maintenance costs and any material drawbacks, not only benefits.
- Preserve the exact status vocabulary and date format from the template. Use the actual decision date; do not invent approval or acceptance.

## Before finishing

- Check the next ADR number against files already in `docs/adr/` to avoid collisions.
- Compare the finished document against `docs/adr/adr-template.md` for all required metadata, headings, order, and bullet formatting.
- If asked only to draft content, return the text without creating a repository file. If asked to create the ADR, save it in `docs/adr/` with the next number.