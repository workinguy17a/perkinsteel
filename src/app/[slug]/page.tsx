import type { Metadata } from "next";
import { notFound } from "next/navigation";
import InnerBanner from "@/components/Common/InnerBanner";
import { LegalPagesService } from "@/services/legal-pages.service";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

async function loadPage(slug: string) {
  try {
    return await LegalPagesService.getPageBySlug(slug);
  } catch (error) {
    console.error(`Unable to load WordPress page "${slug}":`, error);
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await loadPage(slug);

  return {
    title: page ? `${page.title} | Perkin Steel` : "Page Not Found | Perkin Steel",
  };
}

export default async function WordPressContentPage({ params }: Props) {
  const { slug } = await params;
  const page = await loadPage(slug);

  if (!page) notFound();

  return (
    <>
      <InnerBanner
        title={page.title}
        image={page.featuredImage.url}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: page.title },
        ]}
      />

      <section className="wordpress-content-page">
        <div
          className="wordpress-content-page__body"
          dangerouslySetInnerHTML={{ __html: page.content }}
        />
      </section>
    </>
  );
}
