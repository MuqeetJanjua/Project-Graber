import http from 'node:http';
import { URL } from 'node:url';
import { getSettings } from '../config.js';

const SCOPES = [
  'read_public',
  // Human-readable names from API Center (exact strings when configuring the key):
  // Common Entities - Read-Only Access, Read marketplace Job Postings, Submit Proposal
].join(' ');

export function buildAuthorizeUrl(state) {
  const { upwork } = getSettings();
  if (!upwork.clientId) {
    throw new Error('Set UPWORK_CLIENT_ID in .env (from https://www.upwork.com/developer/keys/apply)');
  }
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: upwork.clientId,
    redirect_uri: upwork.redirectUri,
    state,
  });
  return `${upwork.authorizeUrl}?${params.toString()}`;
}

export async function exchangeCodeForToken(code) {
  const { upwork } = getSettings();
  if (!upwork.clientId || !upwork.clientSecret) {
    throw new Error('UPWORK_CLIENT_ID and UPWORK_CLIENT_SECRET required for token exchange');
  }

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: upwork.redirectUri,
    client_id: upwork.clientId,
    client_secret: upwork.clientSecret,
  });

  const res = await fetch(upwork.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(`Token exchange failed: ${JSON.stringify(json)}`);
  }
  return json;
}

/**
 * Starts a one-shot local callback server for OAuth code capture.
 * @param {number} port
 * @returns {Promise<{ code: string; state: string }>}
 */
export function waitForOAuthCallback(port) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const url = new URL(req.url || '/', `http://127.0.0.1:${port}`);
        if (url.pathname !== '/callback') {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const code = url.searchParams.get('code');
        const state = url.searchParams.get('state') || '';
        const err = url.searchParams.get('error');
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end('<h1>Authorization complete</h1><p>You can close this tab and return to the terminal.</p>');
        server.close();
        if (err) reject(new Error(`OAuth error: ${err}`));
        else if (!code) reject(new Error('Missing code in callback'));
        else resolve({ code, state });
      } catch (e) {
        reject(e);
      }
    });
    server.on('error', reject);
    server.listen(port, '127.0.0.1');
  });
}

export function printAuthInstructions() {
  const { oauthCallbackPort } = getSettings();
  const state = `grabber-${Date.now()}`;
  let authorizeUrl;
  try {
    authorizeUrl = buildAuthorizeUrl(state);
  } catch (e) {
    console.error(e.message);
    console.log('\nFeasibility doc: see opportunity-grabber README and store internal/upwork-api-feasibility.md');
    return;
  }

  console.log('Upwork OAuth2 connect\n');
  console.log('1. Ensure your API key redirect URI matches:', getSettings().upwork.redirectUri);
  console.log('2. Open this URL in a browser logged into Muqeet\'s Upwork account:\n');
  console.log(authorizeUrl);
  console.log('\n3. For automated capture, re-run: node src/cli.js auth --listen');
  console.log(`   (listens on 127.0.0.1:${oauthCallbackPort}/callback)\n`);
  console.log('Required API Center scopes:');
  console.log('  - Common Entities - Read-Only Access');
  console.log('  - Read marketplace Job Postings');
  console.log('  - Submit Proposal');
}

export async function runAuthListenFlow() {
  const { oauthCallbackPort } = getSettings();
  const state = `grabber-${Date.now()}`;
  const authorizeUrl = buildAuthorizeUrl(state);
  console.log('Waiting for callback on', getSettings().upwork.redirectUri);
  console.log('Open:\n', authorizeUrl, '\n');
  const { code, state: returnedState } = await waitForOAuthCallback(oauthCallbackPort);
  if (returnedState && returnedState !== state) {
    console.warn('Warning: state mismatch');
  }
  const tokens = await exchangeCodeForToken(code);
  console.log('\nToken response (store in .env, do not commit):\n');
  console.log(`UPWORK_ACCESS_TOKEN=${tokens.access_token}`);
  if (tokens.refresh_token) console.log(`UPWORK_REFRESH_TOKEN=${tokens.refresh_token}`);
}