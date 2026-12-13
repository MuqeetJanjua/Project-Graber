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
npm run dry-run
```

This runs a mock `marketplaceJobPostingsSearch`, writes `data/opportunities.json`, and creates a sample draft under `data/pending-approvals/`.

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

Paste tokens into `.env` (`UPWORK_ACCESS_TOKEN`, `UPWORK_REFRESH_TOKEN`). Set `UPWORK_API_TENANT_ID` and `UPWORK_TEAM_ORG_ID` from GraphQL organization queries after connect.

**Do not** commit `.env` or scrape browser sessions.

## Workflow

```bash
npm run search
npm run draft -- dry-run-job-001   # or use job id from search output
npm run list-pending
npm run approve -- <draft-uuid>
npm run submit -- <draft-uuid>     # calls createJobProposal only when approved
```

`submit` refuses drafts that are not `approved`. With `DRY_RUN=true` and no token, submit returns a **simulated** result instead of hitting Upwork.

## Architecture

| Path | Role |
|------|------|
| `src/cli.js` | Command entry (`search`, `draft`, `approve`, `submit`, `auth`) |
| `src/config.js` | Env loading and paths to `config/` and `data/` |
| `src/upwork/client.js` | GraphQL HTTP client |
| `src/upwork/oauth.js` | OAuth2 authorize + token exchange |
| `src/upwork/queries.js` | `marketplaceJobPostingsSearch`, `createJobProposal` |
| `src/proposals/draft.js` | Cover-letter drafts |
| `src/proposals/submit.js` | Approval gate before mutation |
| `src/storage/approvals.js` | Pending draft list and approve |
| `src/dry-run/fixtures.js` | Offline demo data |
| `config/` | Search filters and profile voice |
| `data/` | Local opportunities and pending approvals (gitignored) |

## API reference

- GraphQL endpoint: `POST https://api.upwork.com/graphql`
- Docs: https://www.upwork.com/developer/documentation/graphql/api/docs/index.html
