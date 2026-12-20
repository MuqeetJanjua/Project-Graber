/** @typedef {import('./client.js').GraphQLRequest} GraphQLRequest */

export const SEARCH_JOBS_QUERY = `
query SearchJobs($filter: MarketplaceJobPostingsSearchFilter) {
  marketplaceJobPostingsSearch(
    marketPlaceJobFilter: $filter
    searchType: USER_JOBS_SEARCH
    sortAttributes: [{ field: RECENCY }]
  ) {
    totalCount
    edges {
      node {
        id
        title
        description
        ciphertext
        amount {
          displayValue
          currency
        }
        skills {
          name
        }
        client {
          totalFeedback
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
`;

export const USER_QUERY = `
query user {
  user {
    id
    nid
    rid
    email
    name
  }
}
`;

export const COMPANY_SELECTOR_QUERY = `
query companySelector {
  companySelector {
    items {
      title
      organizationId
      organizationRid
      typeTitle
      organizationType
    }
  }
}
`;

export const ORGANIZATION_QUERY = `
query organization {
  organization {
    id
    name
    type
    childOrganizations {
      id
      name
      type
    }
  }
}
`;

export const CREATE_PROPOSAL_MUTATION = `
mutation createJobProposal($input: CreateJobProposalInput!) {
  createJobProposal(input: $input) {
    newProposalId
    status
    error
  }
}
`;

/**
 * Build a minimal filter; extend as Upwork filter schema is wired to search-profile.json.
 * @param {{ skillsAny?: string[] }} profile
 */
export function buildSearchVariables(profile) {
  const skills = profile.skillsAny || [];
  return {
    filter: {
      skillExpression_eq: skills.length ? skills.join(' OR ') : undefined,
    },
  };
}