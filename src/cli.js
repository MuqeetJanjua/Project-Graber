#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getSettings, paths, loadJson } from './config.js';
import { upworkGraphQL } from './upwork/client.js';
import { SEARCH_JOBS_QUERY, buildSearchVariables } from './upwork/queries.js';
import { mockSearchResult } from './dry-run/fixtures.js';
import { buildDraftProposal, savePendingDraft, loadMuqeetProfile } from './proposals/draft.js';
import { submitApprovedProposal } from './proposals/submit.js';
import { approveDraft, rejectDraft, listPendingDrafts } from './storage/approvals.js';
import { findJobById } from './storage/opportunities.js';
import { appendAudit, auditPath } from './storage/audit.js';
import { printAuthInstructions, runAuthListenFlow, refreshAccessToken, persistTokens } from './upwork/oauth.js';
import { fetchAccountContext, printAccountContext } from './upwork/account.js';

const [command, ...args] = process.argv.slice(2);

async function runSearch() {
  const settings = getSettings();
  const profile = loadJson(paths.searchProfile);

  let data;
  if (settings.dryRun && !settings.upwork.accessToken) {
    console.log('(dry-run) Using mock job postings\n');
    data = mockSearchResult();
  } else {
    data = await upworkGraphQL(settings.upwork, {
      query: SEARCH_JOBS_QUERY,
      variables: buildSearchVariables(profile),
    });
  }

  const connection = data.marketplaceJobPostingsSearch;
  console.log(`Found ${connection.totalCount} job(s)\n`);
  for (const edge of connection.edges || []) {
    const n = edge.node;
    console.log(`- ${n.title} (${n.id})`);
    if (n.amount?.displayValue) console.log(`  Budget: ${n.amount.displayValue}`);
  }

  const out = resolve(paths.data, 'opportunities.json');
  writeFileSync(out, JSON.stringify(connection, null, 2), 'utf8');
  console.log(`\nWrote ${out}`);
}

async function runDryRun() {
  await runSearch();
  const settings = getSettings();
  const profile = loadMuqeetProfile();
  const mock = mockSearchResult();
  const first = mock.marketplaceJobPostingsSearch.edges[0]?.node;
  if (!first) {
    console.log('No mock jobs');
    return;
  }
  const draft = buildDraftProposal(first, profile);
  const file = savePendingDraft(draft);
  console.log(`\nCreated sample draft: ${file}`);
  console.log(`Approve: npm run approve -- ${draft.id}`);
  console.log(`Submit (gated): npm run submit -- ${draft.id}`);
}

async function runDraft() {
  const profile = loadMuqeetProfile();
  const jobId = args[0];
  if (!jobId) {
    console.error('Usage: npm run draft -- <jobId>');
    process.exit(1);
  }
  const job = findJobById(jobId);
  if (!job) {
    console.error('Job not found. Run npm run search (or dry-run) first.');
    process.exit(1);
  }
  const draft = buildDraftProposal(job, profile);
  const file = savePendingDraft(draft);
  console.log('Draft saved:', file);
}

async function main() {
  switch (command) {
    case 'dry-run':
      await runDryRun();
      break;
    case 'search':
      await runSearch();
      break;
    case 'draft':
      await runDraft();
      break;
    case 'approve': {
      const id = args[0];
      if (!id) {
        console.error('Usage: npm run approve -- <draft-uuid>');
        process.exit(1);
      }
      const draft = approveDraft(id);
      appendAudit('approve', { draftId: id, jobReference: draft.jobReference });
      console.log(`Approved ${id} at ${draft.approvedAt}`);
      console.log('Submit only when ready: npm run submit --', id);
      break;
    }
    case 'reject': {
      const id = args[0];
      const reason = args.slice(1).join(' ') || '';
      if (!id) {
        console.error('Usage: npm run reject -- <draft-uuid> [reason]');
        process.exit(1);
      }
      const draft = rejectDraft(id, reason);
      appendAudit('reject', { draftId: id, reason });
      console.log(`Rejected ${id} at ${draft.rejectedAt}`);
      break;
    }
    case 'submit': {
      const id = args[0];
      if (!id) {
        console.error('Usage: npm run submit -- <draft-uuid>');
        process.exit(1);
      }
      const settings = getSettings();
      const result = await submitApprovedProposal(id, settings);
      console.log(JSON.stringify(result, null, 2));
      break;
    }
    case 'list-pending': {
      const drafts = listPendingDrafts();
      for (const d of drafts) {
        console.log(`${d.id} [${d.status}] ${d.jobTitle}`);
      }
      break;
    }
    case 'auth':
      if (args.includes('--listen')) {
        await runAuthListenFlow();
      } else {
        printAuthInstructions();
      }
      break;
    case 'whoami': {
      const settings = getSettings();
      const ctx = await fetchAccountContext(settings.upwork, { dryRun: settings.dryRun });
      printAccountContext(ctx);
      break;
    }
    case 'refresh-token': {
      const tokens = await refreshAccessToken();
      const file = persistTokens(tokens);
      appendAudit('token_refresh', { file });
      console.log(`Refreshed tokens → ${file}`);
      console.log(`UPWORK_ACCESS_TOKEN=${tokens.access_token}`);
      break;
    }
    default:
      console.log(`Opportunity Grabber (Project Graber)

Commands:
  dry-run         Mock search + sample draft (no credentials)
  search          marketplaceJobPostingsSearch (or mock if DRY_RUN)
  draft <jobId>   Create pending draft JSON
  approve <id>    Mark draft approved (required before submit)
  reject <id>     Reject draft (blocks submit)
  submit <id>     createJobProposal — only if approved
  list-pending    List drafts in data/pending-approvals/
  whoami          User + org IDs for .env (mock in dry-run)
  refresh-token   OAuth refresh → data/tokens.json
  auth [--listen] OAuth2 connect instructions / local callback

Audit log: ${auditPath()}
`);
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});