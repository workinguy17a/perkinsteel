import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import InnerBanner from "@/components/Common/InnerBanner";
import ProductService from "@/services/product.service";
import BestSellingSlider from "@/components/Shop/BestSellingSlider";
import ShopCategorySections from "@/components/Shop/ShopCategorySections";
import UspBar from "@/components/Global/UspBar";
import Testimonials from "@/components/ClientTestimonials/ClientTestimonials";

export default async function ShopPage() {
   const [
      shopPage,
      categories,
      bestSellingProducts,
    ] = await Promise.all([
      ProductService.getShopPage(),
      ProductService.getMainCategories(),
      ProductService.getBestSellingProducts(10),
    ]); 
  return (
    <main>
      <InnerBanner
        description={shopPage.description}
        image={shopPage.image.url}
        breadcrumbs={[
          {
            label: "Home",
            href: "/",
          },
          {
            label: shopPage.title,
          },
        ]}
      />

      <UspBar />

      {/* =========================
          SHOP BY CATEGORY
      ========================== */}

      <section className="py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4">

          <h2 className="mb-10 text-center text-[30px] font-bold">
            Shop By Category
          </h2>

          <div className="flex flex-wrap justify-center gap-4 sm:gap-5 lg:gap-6">
            {categories.map((category: any) => (
                <Link
                key={category.id}
                href={`/category/${category.slug}`}
                className="
                    group
                    flex
                    basis-[calc(50%-8px)]
                    flex-col
                    items-center
                    text-center

                    sm:basis-[calc(33.333%-14px)]
                    lg:basis-[calc(16.666%-20px)]
                "
                >
                <div className="relative mb-3 aspect-square w-full max-w-[140px] overflow-hidden rounded-full bg-gray-100">
                    {category.image?.url && (
                    <Image
                        src={category.image.url}
                        alt={category.image.alt || category.name}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    )}
                </div>

                <h3 className="text-sm font-semibold sm:text-[15px]">
                    {category.name}
                </h3>
                </Link>
            ))}
            </div>

        </div>
      </section>


      {/* =========================
          BEST SELLING PRODUCTS
      ========================== */}

      {bestSellingProducts.length > 0 && (
        <section className="pb-14 lg:pb-16">
          <div className="max-w-7xl mx-auto px-4">

            <BestSellingSlider
                products={bestSellingProducts}
                desktopSlides={5}
            />

          </div>
        </section>
      )}


      {/* =========================
          CATEGORY COLLECTIONS
      ========================== */}

      <Suspense fallback={<div className="min-h-64" aria-hidden="true" />}>
        <ShopCategorySections categories={categories} />
      </Suspense>

      {/* Testimonials */}
          <Testimonials />
      

    </main>
  );
}
