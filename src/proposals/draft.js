import { randomUUID } from 'node:crypto';
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { paths, loadJson } from '../config.js';

/**
 * @param {{ id: string; title: string; jobReference?: string }} job
 * @param {{ defaultCoverLetterIntro?: string; pitchSummary?: string }} profile
 */
export function buildDraftProposal(job, profile) {
  const intro = profile.defaultCoverLetterIntro || '';
  const summary = profile.pitchSummary || '';
  const coverLetter = `${intro}\n\n${summary}\n\nRe: ${job.title}\n\n[Edit this draft before approval.]`;

  return {
    id: randomUUID(),
    jobId: job.id,
    jobReference: job.jobReference || job.id,
    jobTitle: job.title,
    coverLetter,
    chargedAmount: null,
    status: 'pending_approval',
    approvedAt: null,
    submittedAt: null,
    createdAt: new Date().toISOString(),
  };
}

export function savePendingDraft(draft) {
  applyContractorDefaults(draft);
  const file = resolve(paths.pendingApprovals, `${draft.id}.json`);
  writeFileSync(file, JSON.stringify(draft, null, 2), 'utf8');
  return file;
}

export function loadMuqeetProfile() {
  return loadJson(paths.muqeetProfile);
}

export function loadContractorDefaults() {
  const file = resolve(paths.root, 'config', 'contractor.json');
  if (!existsSync(file)) return {};
  return JSON.parse(readFileSync(file, 'utf8'));
}

export function applyContractorDefaults(draft) {
  const defaults = loadContractorDefaults();
  if (defaults.selectedContractor && !draft.selectedContractor) {
    draft.selectedContractor = defaults.selectedContractor;
  }
  if (defaults.defaultChargedAmount != null && draft.chargedAmount == null) {
    draft.chargedAmount = defaults.defaultChargedAmount;
  }
  return draft;
}