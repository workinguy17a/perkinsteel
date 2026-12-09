export const GET_POLICY_PAGES = `
  query GetPolicyPages {
    pages(first: 100) {
      nodes {
        title
        slug
        uri
      }
    }
  }
`;

export const GET_PAGE_BY_SLUG = `
  query GetPageBySlug($slug: ID!) {
    page(id: $slug, idType: URI) {
      title
      content
      slug
      featuredImage {
        node {
          sourceUrl
          altText
        }
      }
    }
  }
`;
