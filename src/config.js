import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

function loadEnvFile() {
  const envPath = resolve(root, '.env');
  if (!existsSync(envPath)) return;
  const text = readFileSync(envPath, 'utf8');
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) process.env[key] = value;
  }
}

loadEnvFile();

function loadTokenFile() {
  const tokenPath = resolve(root, 'data', 'tokens.json');
  if (!existsSync(tokenPath)) return null;
  try {
    return JSON.parse(readFileSync(tokenPath, 'utf8'));
  } catch {
    return null;
  }
}

export const paths = {
  root,
  data: resolve(root, 'data'),
  pendingApprovals: resolve(root, 'data', 'pending-approvals'),
  searchProfile: resolve(root, 'config', 'search-profile.json'),
  muqeetProfile: resolve(root, 'config', 'muqeet-profile.json'),
};

export function getSettings() {
  const dryRunEnv = process.env.DRY_RUN;
  const dryRun =
    dryRunEnv === undefined || dryRunEnv === '' || dryRunEnv === 'true' || dryRunEnv === '1';

  const fileTokens = loadTokenFile();

  return {
    dryRun,
    upwork: {
      clientId: process.env.UPWORK_CLIENT_ID || '',
      clientSecret: process.env.UPWORK_CLIENT_SECRET || '',
      redirectUri:
        process.env.UPWORK_REDIRECT_URI || 'http://127.0.0.1:3847/callback',
      accessToken: process.env.UPWORK_ACCESS_TOKEN || fileTokens?.access_token || '',
      refreshToken: process.env.UPWORK_REFRESH_TOKEN || fileTokens?.refresh_token || '',
      tenantId: process.env.UPWORK_API_TENANT_ID || '',
      teamOrgId: process.env.UPWORK_TEAM_ORG_ID || '',
      graphqlUrl: 'https://api.upwork.com/graphql',
      authorizeUrl: 'https://www.upwork.com/ab/account-security/oauth2/authorize',
      tokenUrl: 'https://www.upwork.com/api/v3/oauth2/token',
    },
    oauthCallbackPort: Number(process.env.OAUTH_CALLBACK_PORT || 3847),
  };
}

export function loadJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}