/**
 * @typedef {{ query: string; variables?: Record<string, unknown> }} GraphQLRequest
 */

/**
 * @param {{ accessToken: string; tenantId?: string; graphqlUrl: string }} cfg
 * @param {GraphQLRequest} body
 */
export async function upworkGraphQL(cfg, body) {
  if (!cfg.accessToken) {
    throw new Error('Missing UPWORK_ACCESS_TOKEN. Run auth flow or set DRY_RUN=true.');
  }

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${cfg.accessToken}`,
  };
  if (cfg.tenantId) {
    headers['X-Upwork-API-TenantId'] = cfg.tenantId;
  }

  const res = await fetch(cfg.graphqlUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Upwork GraphQL non-JSON response (${res.status}): ${text.slice(0, 200)}`);
  }

  if (!res.ok) {
    throw new Error(`Upwork HTTP ${res.status}: ${text.slice(0, 500)}`);
  }
  if (json.errors?.length) {
    const msg = json.errors.map((e) => e.message).join('; ');
    throw new Error(`Upwork GraphQL errors: ${msg}`);
  }
  return json.data;
}