# Opportunity Grabber

Upwork-first freelance opportunity finder for **Muqeet Ahmad** (Project Graber). Discovers jobs via official GraphQL, drafts proposals locally, and **submits only after explicit approval**—never auto-submit.

Also aware of:

- Fiverr: https://www.fiverr.com/sellers/muqeet_janjua (manual / future phase; no API in v0.1)
- Company context: https://4m-digi-tech.com/

## Requirements

- Node.js 18+
- Upwork OAuth 2.0 API key: https://www.upwork.com/developer/keys/apply

### API scopes to enable

1. Common Entities - Read-Only Access
2. Read marketplace Job Postings
3. Submit Proposal

## Quick start (no credentials)

```bash
npm install   # no production dependencies
npm run dry-run
npm run whoami
```

This runs a mock `marketplaceJobPostingsSearch`, writes `data/opportunities.json`, creates a sample draft under `data/pending-approvals/`, and prints mock org/user IDs via `whoami`.

## Configuration

```bash
cp .env.example .env
# Edit .env — keep DRY_RUN=true until tokens exist
```

Tune filters in `config/search-profile.json` and voice in `config/muqeet-profile.json`.

## OAuth2 (Muqeet's Upwork account)

```bash
npm run auth:upwork
# Or automated local callback:
node src/cli.js auth --listen
```

Successful `auth --listen` writes `data/tokens.json` (gitignored). You can also paste tokens into `.env`.

Run `npm run whoami` to print `user.id`, `user.nid`, and company selector organization IDs for:

- `UPWORK_API_TENANT_ID`
- `UPWORK_TEAM_ORG_ID`
- `config/contractor.json` → `selectedContractor` (see `contractor.json.example`)

Refresh access tokens: `npm run refresh-token`

**Do not** commit `.env` or scrape browser sessions.

## Workflow

```bash
npm run search
npm run draft -- dry-run-job-001   # or use job id from search output
npm run list-pending
npm run approve -- <draft-uuid>
npm run reject -- <draft-uuid>     # optional reason text after id
npm run submit -- <draft-uuid>     # calls createJobProposal only when approved
```

`submit` refuses drafts that are not `approved`. With `DRY_RUN=true` and no token, submit returns a **simulated** result instead of hitting Upwork. Approve/submit/reject events append to `data/audit.jsonl`.

### Fiverr (manual)

See `config/fiverr-checklist.md` — no API integration in v0.2.

## Architecture

| Path | Role |
|------|------|
| `src/cli.js` | Command entry (`search`, `draft`, `approve`, `reject`, `submit`, `whoami`, `auth`) |
| `src/config.js` | Env loading and paths to `config/` and `data/` |
| `src/upwork/client.js` | GraphQL HTTP client |
| `src/upwork/oauth.js` | OAuth2 authorize + token exchange |
| `src/upwork/queries.js` | `marketplaceJobPostingsSearch`, `createJobProposal` |
| `src/upwork/account.js` | User + org discovery for `.env` |
| `src/storage/audit.js` | Append-only audit log |
| `src/proposals/draft.js` | Cover-letter drafts |
| `src/proposals/submit.js` | Approval gate before mutation |
| `src/storage/approvals.js` | Pending draft list and approve |
| `src/dry-run/fixtures.js` | Offline demo data |
| `config/` | Search filters and profile voice |
| `data/` | Local opportunities and pending approvals (gitignored) |

## API reference

- GraphQL endpoint: `POST https://api.upwork.com/graphql`
- Docs: https://www.upwork.com/developer/documentation/graphql/api/docs/index.html

## Project docs (Agent Store)

- `/cursor/stores/self/docs/project-context.md`
- `/cursor/stores/self/internal/upwork-api-feasibility.md`
- `/cursor/stores/self/plans/opportunity-grabber.plan.md`
