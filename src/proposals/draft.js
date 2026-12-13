import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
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
  const file = resolve(paths.pendingApprovals, `${draft.id}.json`);
  writeFileSync(file, JSON.stringify(draft, null, 2), 'utf8');
  return file;
}

export function loadMuqeetProfile() {
  return loadJson(paths.muqeetProfile);
}