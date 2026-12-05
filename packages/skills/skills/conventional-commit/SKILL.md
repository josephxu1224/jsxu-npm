---
name: conventional-commit
description: Draft Conventional Commits titles and messages from a change summary or Git diff. Use when the user asks for a commit title, a commit message, or help committing changes.
---

# Conventional Commit

```text
<type>[(<scope>)][!]: <subject>

[body]

[footer(s)]
```

Square brackets mark optional elements. Separate the header, body, and footers with blank lines.

## Title

- Write the subject in English using 10–20 words by default. Count the words in `<subject>`. Follow any title length requested by the user.
- Start with a lowercase imperative verb, preserve the casing of names and identifiers, and omit the trailing period.
- Use an established repository scope when it identifies the affected module. A commit that spans multiple modules may omit the scope.
- Use `feat` for new capabilities, `fix` for incorrect behavior, and `refactor` for implementation changes that preserve external behavior.
- Use `docs` for documentation, `style` for code formatting, `perf` for performance, `test` for tests, `build` for build tooling or dependencies, `ci` for CI workflows, and `chore` for routine maintenance.

## Body and breaking changes

- When a body is included, write 10–30 English words that explain the reason or impact of the change. Apply the word limit to the body itself.
- For a breaking change, place `!` immediately before the colon and describe the compatibility change in the subject. In a full message, also add a `BREAKING CHANGE:` footer that explains who is affected and how to migrate.
- When asked only for a title, return the header alone. Stage or commit changes only when the user asks to make a commit.

## Examples

```text
fix: preserve existing skill files unless the installer explicitly requests an overwrite

Local skill customizations should survive routine reinstalls, while explicit overwrites let users refresh existing bundled files.
```

```text
fix(design)!: require React 19 for reliable DOM refs in composed dialog triggers

The previous React peer range allowed React 18, which loses the button ref when Radix composes the dialog trigger.

BREAKING CHANGE: Consumers must upgrade React and React DOM to version 19.
```
