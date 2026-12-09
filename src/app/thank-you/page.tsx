import type { Metadata } from "next";
import Link from "next/link";
import InnerBanner from "@/components/Common/InnerBanner/InnerBanner";
import { ThankYouService } from "@/services/thank-you.service";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const page = await ThankYouService.getPage();

  return {
    title: `${page.title} | Perkin Steel`,
    description: "Your message has been sent to the Perkin Steel team.",
  };
}

export default async function ThankYouPage() {
  const page = await ThankYouService.getPage();

  return (
    <>
      <InnerBanner
        title={page.bannerTitle}
        description={page.bannerText}
        image={page.bannerImage.url}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: page.title },
        ]}
      />

      <section className="bg-[#f8f8f8] px-4 py-16 sm:py-24">
        <div className="mx-auto max-w-3xl">
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="h-2 bg-[#b40000]" />

            <div className="px-6 py-12 text-center sm:px-12 sm:py-16">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-50 text-[#b40000]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-10 w-10"
                >
                  <path
                    d="m5 12.5 4.5 4.5L19 7"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>

              <p className="mt-7 text-sm font-bold uppercase tracking-[0.18em] text-[#b40000]">
                Message received
              </p>
              <h1 className="mt-3 text-3xl font-bold text-[#171717] sm:text-4xl">
                {page.title}
              </h1>
              {page.content ? (
                <div
                  className="mx-auto mt-4 max-w-xl leading-7 text-gray-600"
                  dangerouslySetInnerHTML={{ __html: page.content }}
                />
              ) : (
                <p className="mx-auto mt-4 max-w-xl leading-7 text-gray-600">
                  Your message has been sent successfully. Our team will get
                  back to you as soon as possible.
                </p>
              )}

              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link
                  href="/"
                  className="inline-flex min-h-12 items-center justify-center rounded-md bg-[#b40000] px-7 font-semibold text-white transition hover:bg-[#970000]"
                >
                  Back to Home
                </Link>
                <Link
                  href="/shop"
                  className="inline-flex min-h-12 items-center justify-center rounded-md border border-gray-300 bg-white px-7 font-semibold text-[#171717] transition hover:border-[#b40000] hover:text-[#b40000]"
                >
                  Continue Shopping
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
