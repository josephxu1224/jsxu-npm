---
name: conventional-commit
description: Write git commit messages following the Conventional Commits spec. Use when committing code or when the user asks for a commit message.
---

# Conventional Commit

Write commit messages as `<type>(<scope>): <subject>`.

- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `chore`.
- Subject: imperative mood, lowercase, no trailing period, <= 72 chars.
- Breaking changes: add `!` after type/scope and a `BREAKING CHANGE:` footer.

Example:

```
feat(auth): support wechat oauth login

BREAKING CHANGE: `login()` now returns a Promise.
```
