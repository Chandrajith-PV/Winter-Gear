# Git workflow

```
main        <- stable, only merged from develop after review
 └─ develop <- integration branch, all features merge here
     ├─ feature/customer
     ├─ feature/shops
     ├─ feature/booking
     └─ feature/payments-admin
```

## One-time setup (lead)
```bash
cd wintergear
git init -b main
git add . && git commit -m "chore: initial project foundation"
git remote add origin <github-repo-url>
git push -u origin main
git checkout -b develop && git push -u origin develop
git checkout -b feature/customer && git push -u origin feature/customer
```
On GitHub: protect `main` and `develop` (Settings > Branches: require a pull request before merging).

## Everyday flow (each member)
```bash
git clone <repo-url> && cd wintergear
git checkout develop && git pull
git checkout -b feature/<your-branch>     # or: git checkout feature/<your-branch>
# ... work, commit small and often ...
git add . && git commit -m "feat(shops): add product form"
git fetch origin && git merge origin/develop   # pull in others' work before pushing
git push -u origin feature/<your-branch>
```
Then open a **Pull Request into `develop`**. The lead reviews and merges.

## Rules
- Never commit to `main` or `develop` directly.
- Stay inside your own area (see CLAUDE.md "Ownership"). Shared files: ask first.
- Commit messages: `feat(scope): ...`, `fix(scope): ...`, `docs: ...`, `chore: ...`.
- Never commit `.env*`, `samconfig.toml`, AWS keys.
- After merging, the next person starts from the **updated `develop`**.

## Order of work
1. Member 1 (`feature/customer`): foundation, done. Lead merges first.
2. Member 2 (`feature/shops`): needs 1 merged.
3. Member 3 (`feature/booking`): needs 1 and 2 (products and stock).
4. Member 4 (`feature/payments-admin`): needs 1, 2 and 3 (orders and bookings).
