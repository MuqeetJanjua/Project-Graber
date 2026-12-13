import { appendFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { paths } from '../config.js';

const auditFile = resolve(paths.data, 'audit.jsonl');

function ensureDataDir() {
  if (!existsSync(paths.data)) {
    mkdirSync(paths.data, { recursive: true });
  }
}

/**
 * @param {string} action
 * @param {Record<string, unknown>} payload
 */
export function appendAudit(action, payload) {
  ensureDataDir();
  const line = JSON.stringify({
    at: new Date().toISOString(),
    action,
    ...payload,
  });
  appendFileSync(auditFile, `${line}\n`, 'utf8');
}

export function auditPath() {
  return auditFile;
}