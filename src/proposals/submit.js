import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
import { paths } from '../config.js';
import { upworkGraphQL } from '../upwork/client.js';
import { CREATE_PROPOSAL_MUTATION } from '../upwork/queries.js';
import { appendAudit } from '../storage/audit.js';

/**
 * Submission is blocked unless draft.status === 'approved'.
 * Never auto-submits.
 *
 * @param {string} draftId
 * @param {{ dryRun: boolean; upwork: import('../config.js').getSettings extends () => infer R ? R['upwork'] : never }} settings
 */
export async function submitApprovedProposal(draftId, settings) {
  const file = resolve(paths.pendingApprovals, `${draftId}.json`);
  if (!existsSync(file)) {
    throw new Error(`No pending draft found for id ${draftId}`);
  }

  const draft = JSON.parse(readFileSync(file, 'utf8'));

  if (draft.status !== 'approved') {
    throw new Error(
      `Draft ${draftId} is not approved (status=${draft.status}). Run: npm run approve -- ${draftId}`,
    );
  }

  if (settings.dryRun && !settings.upwork.accessToken) {
    const simulated = {
      simulated: true,
      message:
        'DRY RUN: would call createJobProposal after approval. Set UPWORK_ACCESS_TOKEN and DRY_RUN=false to submit for real.',
      draftId,
    };
    appendAudit('submit_simulated', { draftId, jobReference: draft.jobReference });
    return simulated;
  }

  if (!settings.upwork.teamOrgId) {
    throw new Error('Set UPWORK_TEAM_ORG_ID before live submit (team organization UID).');
  }

  const input = {
    teamOrgId: settings.upwork.teamOrgId,
    jobReference: draft.jobReference,
    coverLetter: draft.coverLetter,
    chargedAmount: draft.chargedAmount ?? 0,
    selectedContractor: draft.selectedContractor || {
      /* populated after OAuth org discovery */
    },
  };

  if (!input.selectedContractor || Object.keys(input.selectedContractor).length === 0) {
    throw new Error(
      'selectedContractor missing on draft. Extend draft approval step with contractor UID from Upwork profile.',
    );
  }

  const data = await upworkGraphQL(settings.upwork, {
    query: CREATE_PROPOSAL_MUTATION,
    variables: { input },
  });

  const result = data?.createJobProposal;
  draft.status = 'submitted';
  draft.submittedAt = new Date().toISOString();
  draft.submitResult = result;
  writeFileSync(file, JSON.stringify(draft, null, 2), 'utf8');
  appendAudit('submit_live', { draftId, result, jobReference: draft.jobReference });
  return result;
}