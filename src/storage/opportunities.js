import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { paths } from '../config.js';
import { mockSearchResult } from '../dry-run/fixtures.js';

export function loadOpportunitiesFile() {
  const file = resolve(paths.data, 'opportunities.json');
  if (!existsSync(file)) {
    return null;
  }
  return JSON.parse(readFileSync(file, 'utf8'));
}

export function findJobById(jobId) {
  const data = loadOpportunitiesFile();
  const edges = data?.edges;
  if (edges?.length) {
    const hit = edges.find((e) => e.node?.id === jobId);
    if (hit) return hit.node;
  }

  const mock = mockSearchResult();
  return mock.marketplaceJobPostingsSearch.edges.find((e) => e.node.id === jobId)?.node;
}