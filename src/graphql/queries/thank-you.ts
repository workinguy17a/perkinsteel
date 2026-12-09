export const GET_THANK_YOU_PAGE = `
  query GetThankYouPage {
    page(id: "thank-you", idType: URI) {
      title
      content
      thankYou {
        bannerImage {
          node {
            sourceUrl
            altText
          }
        }
        bannerTitle
        bannerText
      }
    }
  }
`;
