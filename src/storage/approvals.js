import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { paths } from '../config.js';

export function listPendingDrafts() {
  if (!existsSync(paths.pendingApprovals)) return [];
  return readdirSync(paths.pendingApprovals)
    .filter((f) => f.endsWith('.json'))
    .map((f) => {
      const full = resolve(paths.pendingApprovals, f);
      const draft = JSON.parse(readFileSync(full, 'utf8'));
      return draft;
    });
}

export function approveDraft(draftId) {
  const file = resolve(paths.pendingApprovals, `${draftId}.json`);
  if (!existsSync(file)) {
    throw new Error(`No pending draft found for id ${draftId}`);
  }
  const draft = JSON.parse(readFileSync(file, 'utf8'));
  if (draft.status === 'submitted') {
    throw new Error(`Draft ${draftId} already submitted`);
  }
  draft.status = 'approved';
  draft.approvedAt = new Date().toISOString();
  writeFileSync(file, JSON.stringify(draft, null, 2), 'utf8');
  return draft;
}

export function rejectDraft(draftId, reason = '') {
  const file = resolve(paths.pendingApprovals, `${draftId}.json`);
  if (!existsSync(file)) {
    throw new Error(`No pending draft found for id ${draftId}`);
  }
  const draft = JSON.parse(readFileSync(file, 'utf8'));
  if (draft.status === 'submitted') {
    throw new Error(`Draft ${draftId} already submitted`);
  }
  draft.status = 'rejected';
  draft.rejectedAt = new Date().toISOString();
  if (reason) draft.rejectReason = reason;
  writeFileSync(file, JSON.stringify(draft, null, 2), 'utf8');
  return draft;
}