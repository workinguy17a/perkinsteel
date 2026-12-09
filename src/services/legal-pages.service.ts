import { graphqlFetch } from "@/graphql/fetcher";
import { GET_PAGE_BY_SLUG, GET_POLICY_PAGES } from "@/graphql/queries/legal-pages";

export interface PolicyPageLink {
  title: string;
  slug: string;
  uri: string;
}

export interface WordPressContentPage {
  title: string;
  content: string;
  slug: string;
  featuredImage: {
    url: string;
    alt: string;
  };
}

interface WordPressPageNode {
  title?: string | null;
  slug?: string | null;
  uri?: string | null;
}

const toPath = (uri?: string | null, slug?: string | null) => {
  const value = uri?.trim() || (slug ? `/${slug}/` : "");
  if (!value) return "";
  return value.startsWith("/") ? value : `/${value}`;
};

export const LegalPagesService = {
  async getPolicyPages(): Promise<PolicyPageLink[]> {
    const data = await graphqlFetch<{
      pages?: { nodes?: WordPressPageNode[] | null } | null;
    }>(GET_POLICY_PAGES);

    return (data.pages?.nodes ?? []).flatMap((page) => {
      const title = page.title?.trim();
      const slug = page.slug?.trim();
      const uri = toPath(page.uri, slug);
      return title && slug && uri ? [{ title, slug, uri }] : [];
    });
  },

  async getPageBySlug(slug: string): Promise<WordPressContentPage | null> {
    const data = await graphqlFetch<{
      page?: {
        title?: string | null;
        content?: string | null;
        slug?: string | null;
        featuredImage?: {
          node?: {
            sourceUrl?: string | null;
            altText?: string | null;
          } | null;
        } | null;
      } | null;
    }>(GET_PAGE_BY_SLUG, { slug });

    const page = data.page;
    if (!page?.title || !page.slug) return null;

    return {
      title: page.title,
      content: page.content ?? "",
      slug: page.slug,
      featuredImage: {
        url: page.featuredImage?.node?.sourceUrl ?? "",
        alt: page.featuredImage?.node?.altText || page.title,
      },
    };
  },
};
