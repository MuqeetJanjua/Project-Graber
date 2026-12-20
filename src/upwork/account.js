import { upworkGraphQL } from './client.js';
import { USER_QUERY, COMPANY_SELECTOR_QUERY, ORGANIZATION_QUERY } from './queries.js';
import { mockAccountContext } from '../dry-run/fixtures.js';

/**
 * @param {{ accessToken: string; tenantId?: string; graphqlUrl: string }} upwork
 * @param {{ dryRun: boolean }} options
 */
export async function fetchAccountContext(upwork, { dryRun }) {
  if (dryRun && !upwork.accessToken) {
    return mockAccountContext();
  }

  const [user, companySelector, organization] = await Promise.all([
    upworkGraphQL(upwork, { query: USER_QUERY }),
    upworkGraphQL(upwork, { query: COMPANY_SELECTOR_QUERY }),
    upworkGraphQL(upwork, { query: ORGANIZATION_QUERY }),
  ]);

  return { user, companySelector, organization };
}

export function printAccountContext(ctx) {
  const u = ctx.user?.user;
  if (u) {
    console.log('Current user:');
    console.log(`  name:  ${u.name}`);
    console.log(`  email: ${u.email}`);
    console.log(`  id:    ${u.id}  (contractor UID candidate for createJobProposal.selectedContractor.id)`);
    console.log(`  nid:   ${u.nid}  (oDeskUserID candidate for selectedContractor.oDeskUserID)`);
    console.log('');
  }

  const items = ctx.companySelector?.companySelector?.items || [];
  if (items.length) {
    console.log('Company selector (use organizationId for UPWORK_API_TENANT_ID / team context):');
    for (const item of items) {
      console.log(`  - ${item.title} [${item.typeTitle || item.organizationType}]`);
      console.log(`    organizationId: ${item.organizationId}`);
    }
    console.log('');
  }

  const org = ctx.organization?.organization;
  if (org) {
    console.log('Default organization:');
    console.log(`  id:   ${org.id}  → UPWORK_API_TENANT_ID / UPWORK_TEAM_ORG_ID`);
    console.log(`  name: ${org.name}`);
    const children = org.childOrganizations || [];
    if (children.length) {
      console.log('  childOrganizations:');
      for (const c of children) {
        console.log(`    - ${c.name} (${c.id})`);
      }
    }
  }

  console.log('\nSuggested .env after review:');
  if (u) {
    console.log(`# UPWORK_TEAM_ORG_ID=${org?.id || '<pick from company selector>'}`);
  }
  console.log('# Copy selectedContractor into draft JSON before submit:');
  if (u) {
    console.log(
      `# "selectedContractor": { "id": "${u.id}", "oDeskUserID": "${u.nid}" }`,
    );
  }
}