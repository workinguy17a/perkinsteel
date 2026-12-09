import { graphqlFetch } from "@/graphql/fetcher";
import { GET_THANK_YOU_PAGE } from "@/graphql/queries/thank-you";

export interface ThankYouPageData {
  title: string;
  bannerTitle: string;
  bannerText: string;
  content: string;
  bannerImage: {
    url: string;
    alt: string;
  };
}

export const ThankYouService = {
  async getPage(): Promise<ThankYouPageData> {
    const data = await graphqlFetch<{
      page?: {
        title?: string | null;
        content?: string | null;
        thankYou?: {
          bannerImage?: {
            node?: {
              sourceUrl?: string | null;
              altText?: string | null;
            } | null;
          } | null;
          bannerTitle?: string | null;
          bannerText?: string | null;
        } | null;
      } | null;
    }>(GET_THANK_YOU_PAGE);

    const page = data?.page;
    const thankYou = page?.thankYou;

    return {
      title: page?.title?.trim() || "Thank You",
      bannerTitle: thankYou?.bannerTitle?.trim() || page?.title?.trim() || "Thank You",
      bannerText: thankYou?.bannerText?.trim() || "",
      content: page?.content || "",
      bannerImage: {
        url: thankYou?.bannerImage?.node?.sourceUrl || "",
        alt: thankYou?.bannerImage?.node?.altText || page?.title || "Thank You",
      },
    };
  },
};
