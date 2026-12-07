export const GET_CATEGORY_PRODUCTS = `
query GetCategoryProducts(
  $slug: ID!
  $first: Int = 100
  $after: String
) {
  productCategory(id: $slug, idType: SLUG) {
    databaseId
    name
    slug
    parent {
      node {
        slug
        acfProductCategory {
          categoryBanner {
            node {
              sourceUrl
              altText
            }
          }
        }
      }
    }
          ancestors(first: 100) {
            nodes {
              slug
            }
          }
    description
    acfProductCategory {
      shortTitle
      categoryBanner {
        node {
          sourceUrl
          altText
        }
      }

      categoryContent

      categoryFaq {
        catQuestion
        catAnswer
      }
      faqTitle
      faqSubText
      faqCta{
          title
          url
          target
        }
    }
    products(first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        databaseId
        slug
        name
        sku
        featured

        image {
          sourceUrl
          altText
        }

        averageRating
        reviewCount

        productCategories {
          nodes {
            name
            slug
            ancestors(first: 100) {
              nodes {
                slug
              }
            }
          }
        }

        

        ... on ProductWithPricing {
          price
          regularPrice
          salePrice
        }
      }
    }
  }
}
`;

// Fetch category fields without resolving the products connection. This is
// useful for categories containing WooCommerce extension product types that
// are not registered in the site's WPGraphQL schema.
export const GET_CATEGORY_METADATA = `
query GetCategoryMetadata($slug: ID!) {
  productCategory(id: $slug, idType: SLUG) {
    databaseId
    name
    slug
    description
    parent {
      node {
        slug
        acfProductCategory {
          categoryBanner {
            node {
              sourceUrl
              altText
            }
          }
        }
      }
    }
    acfProductCategory {
      shortTitle
      categoryBanner {
        node {
          sourceUrl
          altText
        }
      }
      categoryContent
      categoryFaq {
        catQuestion
        catAnswer
      }
      faqTitle
      faqSubText
      faqCta {
        title
        url
        target
      }
    }
  }
}
`;

export const GET_MAIN_PRODUCT_CATEGORIES = `
  query GetMainProductCategories {
    productCategories(
      first: 100
      where: {
        parent: 0
        hideEmpty: true
      }
    ) {
      nodes {
        databaseId
        name
        slug
        description

        image {
          sourceUrl
          altText
        }       
        
      }
    }
  }
`;


export const GET_FEATURED_CATEGORY_PRODUCTS = `
  query GetFeaturedCategoryProducts(
    $slug: ID!
    $first: Int = 100
    $after: String
  ) {
    productCategory(
      id: $slug
      idType: SLUG
    ) {
      databaseId
      name
      slug

      products(
        first: $first
        after: $after
        where: {
          featured: true
        }
      ) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          __typename
          databaseId
          slug
          name
          sku
          featured

          image {
            sourceUrl
            altText
          }

          shortDescription
          description
          averageRating
          reviewCount

          productCategories {
            nodes {
              databaseId
              name
              slug
              ancestors(first: 100) {
                nodes {
                  slug
                }
              }
            }
          }

          ... on ProductWithPricing {
            price
            regularPrice
            salePrice
          }
        }
      }
    }
  }
`;
