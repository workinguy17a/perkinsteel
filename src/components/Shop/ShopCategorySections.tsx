import Link from "next/link";
import AchievementBar from "@/components/Global/acheivementBar";
import ShopProductSlider from "@/components/Shop/ShopProductSlider";
import ProductService from "@/services/product.service";

interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
  shortTitle?: string;
}

export default async function ShopCategorySections({
  categories,
}: {
  categories: Category[];
}) {
  const categorySections = await Promise.all(
    categories.map(async (category) => {
      const data = await ProductService.getProductsByCategory(category.slug, 8);
      return { category, products: data?.products ?? [] };
    })
  );

  return (
    <>
      {categorySections.map((section, index) => {
        if (section.products.length === 0) return null;

        const isDark = index % 2 === 0;
        const isReverse = index % 2 !== 0;

        return (
          <div key={section.category.id}>
            <section
              className={
                isDark
                  ? "catblocks catblocks-dark bg-black py-12 text-white lg:py-14"
                  : "catblocks bg-[#fff1f1] py-12 text-black lg:py-14"
              }
            >
              <div className="max-w-7xl mx-auto px-4">
                <div
                  className={`flex flex-col gap-8 lg:items-center ${
                    isReverse ? "lg:flex-row-reverse" : "lg:flex-row"
                  }`}
                >
                  <div className="w-full lg:basis-[24%] lg:shrink-0">
                    {section.category.shortTitle && (
                      <span className="mb-2 block text-xs font-semibold uppercase text-red-600">
                        {section.category.shortTitle}
                      </span>
                    )}

                    <h2 className="mb-4 text-2xl font-bold leading-tight sm:text-[28px]">
                      {section.category.name} Collection
                    </h2>

                    {section.category.description && (
                      <div
                        className={`mb-5 text-sm leading-6 ${
                          isDark ? "text-gray-300" : "text-gray-700"
                        }`}
                        dangerouslySetInnerHTML={{
                          __html: section.category.description,
                        }}
                      />
                    )}

                    <Link
                      href={`/category/${section.category.slug}`}
                      className="cta-btn"
                    >
                      Shop Now
                    </Link>
                  </div>

                  <div className="min-w-0 w-full lg:flex-1">
                    <ShopProductSlider
                      products={section.products}
                      desktopSlides={4}
                      arrowsLeft={isReverse}
                    />
                  </div>
                </div>
              </div>
            </section>
            {section.category.slug === "kitchenware" && <AchievementBar />}
          </div>
        );
      })}
    </>
  );
}
