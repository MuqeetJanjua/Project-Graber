export const MOCK_JOBS = [
  {
    id: 'dry-run-job-001',
    title: 'React + Node dashboard for analytics',
    description: 'Build a responsive admin dashboard with charts and role-based access.',
    amount: { displayValue: '$2,500', currency: 'USD' },
    skills: [{ name: 'React' }, { name: 'Node.js' }, { name: 'TypeScript' }],
    client: { totalFeedback: 4.9 },
    jobReference: 'dry-run-job-001-ref',
  },
  {
    id: 'dry-run-job-002',
    title: 'API integration and deployment support',
    description: 'Integrate third-party REST APIs and deploy to cloud with CI.',
    amount: { displayValue: '$45/hr', currency: 'USD' },
    skills: [{ name: 'API Integration' }, { name: 'DevOps' }],
    client: { totalFeedback: 4.7 },
    jobReference: 'dry-run-job-002-ref',
  },
];

export function mockAccountContext() {
  return {
    user: {
      user: {
        id: 'dry-run-contractor-uid',
        nid: 'dry-run-odesk-user-id',
        rid: 'dry-run-rid',
        email: 'muqeet@example.com',
        name: 'Muqeet Ahmad (dry-run)',
      },
    },
    companySelector: {
      companySelector: {
        items: [
          {
            title: 'Muqeet Ahmad — Freelancer',
            organizationId: 'dry-run-tenant-org-id',
            typeTitle: 'Freelancer',
            organizationType: 'Individual',
          },
        ],
      },
    },
    organization: {
      organization: {
        id: 'dry-run-tenant-org-id',
        name: 'Muqeet Ahmad (dry-run org)',
        type: 'SoleProprietor',
        childOrganizations: [],
      },
    },
  };
}

export function mockSearchResult() {
  return {
    marketplaceJobPostingsSearch: {
      totalCount: MOCK_JOBS.length,
      edges: MOCK_JOBS.map((node) => ({ node })),
      pageInfo: { hasNextPage: false, endCursor: null },
    },
  };
}