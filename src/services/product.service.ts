import { graphqlFetch } from "@/graphql/fetcher";
import { GET_PRODUCTS,GET_BEST_SELLING_PRODUCTS,SEARCH_PRODUCTS, } from "@/graphql/queries/products";
import { GET_PRODUCT_BY_SLUG, GET_SHOP_PAGE, } from "@/graphql/queries/product";
import {
  GET_CATEGORY_PRODUCTS,
  GET_CATEGORY_METADATA,
  GET_FEATURED_CATEGORY_PRODUCTS,
  GET_MAIN_PRODUCT_CATEGORIES,
} from "@/graphql/queries/category-products";
//import {GET_BEST_SELLING_PRODUCTS} from "@/graphql/queries/products";
import { mapProduct } from "@/mappers/product.mapper";
import { GiftCardOption, Product } from "@/types/product";
import { GET_CATEGORY_CHILDREN } from "@/graphql/queries/category-children";
import { ChildCategory } from "@/types/category";
import { getFrontendUrl } from "@/utils/url";

const WOOCOMMERCE_STORE_API =
  "https://admin.perkinssteel.com/wp-json/wc/store/v1";

function isUnsupportedGraphqlProductType(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message.includes(
      "not supported by the core GraphQL for eCommerce schema"
    )
  );
}

function mapStoreApiProduct(product: any): Product {
  const currencyMinorUnit = Number(product.prices?.currency_minor_unit ?? 2);
  const divisor = 10 ** currencyMinorUnit;
  const price = Number(product.prices?.price ?? 0) / divisor;
  const regularPrice = Number(product.prices?.regular_price ?? 0) / divisor;
  const salePrice = Number(product.prices?.sale_price ?? 0) / divisor;
  const categories = product.categories ?? [];
  const category = categories[0];
  const giftCardAmountAttribute = product.attributes?.find(
    (attribute: any) =>
      attribute.name?.toLowerCase() === "gift card amount" &&
      attribute.has_variations
  );
  const giftCardOptions: GiftCardOption[] = (product.variations ?? [])
    .flatMap((variation: any) => {
      const amountValue = variation.attributes?.find(
        (attribute: any) =>
          attribute.name === giftCardAmountAttribute?.name
      )?.value;
      const amount = Number(
        String(amountValue ?? "").replace(/[^\d.]/g, "")
      );

      return amountValue && amount > 0
        ? [{
            variationId: Number(variation.id),
            value: amountValue,
            amount,
            label: amountValue,
          }]
        : [];
    })

  return {
    id: Number(product.id),
    slug: product.slug ?? "",
    name: product.name ?? "",
    sku: product.sku || undefined,
    image: product.images?.[0]?.src || "/assets/image/no-image.png",
    price,
    priceHtml: product.price_html ?? undefined,
    currency: product.prices?.currency_symbol ?? "",
    regularPrice: regularPrice || undefined,
    regularPriceHtml: undefined,
    salePrice: salePrice || undefined,
    salePriceHtml: undefined,
    featured: Boolean(product.is_featured),
    rating: Number(product.average_rating ?? 0),
    reviewCount: Number(product.review_count ?? 0),
    category: category?.name ?? "",
    categorySlugs: categories.map((item: any) => item.slug).filter(Boolean),
    stockStatus: product.is_in_stock ? "instock" : "outofstock",
    productType: product.type ?? undefined,
    giftCardOptions,
    shortDescription: product.short_description ?? "",
    description: product.description ?? "",
    gallery: (product.images ?? []).map((image: any) => ({
      url: image.src,
      alt: image.alt ?? "",
    })),
  };
}

async function getStoreApiProducts(
  filters: Record<string, string>,
  first: number
): Promise<Product[]> {
  const products: any[] = [];
  const perPage = Math.min(first, 100);
  const pageCount = Number.isFinite(first)
    ? Math.ceil(first / perPage)
    : Number.POSITIVE_INFINITY;

  for (let page = 1; page <= pageCount; page += 1) {
    const url = new URL(`${WOOCOMMERCE_STORE_API}/products`);
    Object.entries(filters).forEach(([key, value]) => {
      url.searchParams.set(key, value);
    });
    url.searchParams.set("per_page", String(perPage));
    url.searchParams.set("page", String(page));

    const response = await fetch(url, {
      next: { revalidate: 60, tags: ["woocommerce-catalog"] },
    });

    if (!response.ok) {
      throw new Error(`WooCommerce Store API returned ${response.status}`);
    }

    const pageProducts = await response.json();
    if (!Array.isArray(pageProducts) || pageProducts.length === 0) break;
    products.push(...pageProducts);
    if (pageProducts.length < perPage) break;
  }

  return products.slice(0, first).map(mapStoreApiProduct);
}

async function getStoreApiProductsByCategory(
  categoryId: number,
  first: number
): Promise<Product[]> {
  return getStoreApiProducts({ category: String(categoryId) }, first);
}

async function getStoreApiProductBySlug(slug: string): Promise<Product | null> {
  const url = new URL(`${WOOCOMMERCE_STORE_API}/products`);
  url.searchParams.set("slug", slug);
  url.searchParams.set("per_page", "1");

  const response = await fetch(url, {
    next: { revalidate: 60, tags: ["woocommerce-catalog"] },
  });
  if (!response.ok) {
    throw new Error(`WooCommerce Store API returned ${response.status}`);
  }

  const products = await response.json();
  return Array.isArray(products) && products.length > 0
    ? mapStoreApiProduct(products[0])
    : null;
}

function mapCategoryMetadata(category: any) {
  const acf = category.acfProductCategory;

  return {
    id: category.databaseId,
    name: category.name,
    slug: category.slug,
    description: category.description ?? "",
    bannerImage: acf?.categoryBanner?.node?.sourceUrl ?? "",
    parentBannerImage:
      category.parent?.node?.acfProductCategory?.categoryBanner?.node
        ?.sourceUrl ?? "",
    shortTitle: acf?.shortTitle ?? "",
    categoryContent: acf?.categoryContent ?? "",
    categoryFaq:
      acf?.categoryFaq?.map((item: any) => ({
        question: item.catQuestion ?? "",
        answer: item.catAnswer ?? "",
      })) ?? [],
    faqTitle: acf?.faqTitle ?? "",
    faqSubText: acf?.faqSubText ?? "",
    faqCta: acf?.faqCta
      ? {
          title: acf.faqCta.title ?? "",
          url: getFrontendUrl(acf.faqCta.url),
          target: acf.faqCta.target ?? "",
        }
      : undefined,
  };
}

class ProductService {
  async getProducts(first = 500): Promise<Product[]> {
    let data: any;
    try {
      data = await graphqlFetch(
        GET_PRODUCTS,
        { first },
        { allowUnsupportedProductTypes: true }
      );
    } catch (error) {
      if (!isUnsupportedGraphqlProductType(error)) throw error;
      return getStoreApiProducts({}, first);
    }

    if (!data?.products?.nodes) {
      return getStoreApiProducts({}, first);
    }

    return data.products.nodes.filter(Boolean).map(mapProduct);
  }

  async getLatestProducts(first = 8): Promise<Product[]> {
    let data: any;
    try {
      data = await graphqlFetch(
        GET_PRODUCTS,
        { first },
        { allowUnsupportedProductTypes: true }
      );
    } catch (error) {
      if (!isUnsupportedGraphqlProductType(error)) throw error;
      return getStoreApiProducts({}, first);
    }

    if (!data?.products?.nodes) {
      return getStoreApiProducts({}, first);
    }

    return data.products.nodes.filter(Boolean).map(mapProduct);
  }

  async getRandomProducts(
    count = 8,
    excludeIds: number[] = []
  ): Promise<Product[]> {
    const products = await this.getProducts();

    const availableProducts = products.filter(
      (product) => !excludeIds.includes(product.id)
    );

    return [...availableProducts]
      .sort(() => Math.random() - 0.5)
      .slice(0, count);
  }

  async getProductsByCategory(
    slug: string,
    first = Number.POSITIVE_INFINITY
  ) {
    const pageSize = Math.min(first, 100);
    let data: any;
    try {
      data = await graphqlFetch(
        GET_CATEGORY_PRODUCTS,
        { slug, first: pageSize, after: null }
      );
    } catch (error) {
      if (!isUnsupportedGraphqlProductType(error)) throw error;

      const metadata: any = await graphqlFetch(
        GET_CATEGORY_METADATA,
        { slug }
      );
      const category = metadata?.productCategory;
      if (!category) return null;

      return {
        category: mapCategoryMetadata(category),
        products: await getStoreApiProductsByCategory(
          Number(category.databaseId),
          first
        ),
      };
    }

    if (!data.productCategory) {
      return null;
    }

    const productNodes = [
      ...(data.productCategory.products?.nodes ?? []),
    ];
    let pageInfo = data.productCategory.products?.pageInfo;

    while (
      pageInfo?.hasNextPage &&
      pageInfo.endCursor &&
      productNodes.length < first
    ) {
      const nextPage: any = await graphqlFetch(
        GET_CATEGORY_PRODUCTS,
        {
          slug,
          first: pageSize,
          after: pageInfo.endCursor,
        }
      );
      const nextCategory = nextPage?.productCategory;
      const nextProducts = nextCategory?.products?.nodes ?? [];

      if (nextProducts.length === 0) {
        break;
      }

      productNodes.push(...nextProducts);
      pageInfo = nextCategory.products.pageInfo;
    }

        return {
      category: mapCategoryMetadata(data.productCategory),

      products:
        productNodes.slice(0, first).map(
          mapProduct
        ),
    };
  }

  async getProductBySlug(
    slug: string
  ): Promise<Product | null> {
    let data: any;
    try {
      data = await graphqlFetch(GET_PRODUCT_BY_SLUG, { slug });
    } catch (error) {
      if (!isUnsupportedGraphqlProductType(error)) throw error;
      return getStoreApiProductBySlug(slug);
    }

    if (!data.product) {
      return getStoreApiProductBySlug(slug);
    }

    const product = mapProduct(data.product);

      product.relatedProducts =
        data.product.related?.nodes
          ?.map(mapProduct)
          ?? [];

      return product;
        }

  async getChildCategories(
    parentSlug: string
  ): Promise<ChildCategory[]> {
    const data: any =
      await graphqlFetch(
        GET_CATEGORY_CHILDREN,
        {
          slug: parentSlug,
        }
      );

    const children =
      data?.productCategory
        ?.children?.nodes ?? [];

    return children.map(
      (category: any) => ({
        id:
          category.databaseId,

        name:
          category.name,

        slug:
          category.slug,

        description:
          category.description ?? "",

        image: {
          url:
            category
              ?.acfProductCategory
              ?.homeIcon
              ?.node
              ?.sourceUrl ?? "",

          alt:
            category
              ?.acfProductCategory
              ?.homeIcon
              ?.node
              ?.altText ?? "",
        },
      })
    );
  }

  async getMainCategories() {
    const data: any =
      await graphqlFetch(
        GET_MAIN_PRODUCT_CATEGORIES
      );

    return (
      data?.productCategories?.nodes?.map(
        (category: any) => ({
          id:
            category.databaseId,

          name:
            category.name ?? "",

          slug:
            category.slug ?? "",

          description:
            category.description ?? "",

          image: {
            url:
              category.image
                ?.sourceUrl ?? "",

            alt:
              category.image
                ?.altText ?? "",
          },

          shortTitle:
            category.acfProductCategory?.shortTitle ?? "",

          children: [],
        })
      ) ?? []
    );
  }

  async getFeaturedProductsByCategory(
    slug: string,
    first = 8
  ): Promise<Product[]> {
    const visitedCategories = new Set<string>();

    const getFeaturedProductsForSlug = async (
      categorySlug: string
    ): Promise<Product[]> => {
      if (visitedCategories.has(categorySlug)) return [];
      visitedCategories.add(categorySlug);

      const featuredProducts: Product[] = [];
      let after: string | undefined;
      let hasNextPage = true;
      let pagesFetched = 0;

      while (
        hasNextPage &&
        featuredProducts.length < first &&
        pagesFetched < 20
      ) {
        pagesFetched += 1;
        const data: any = await graphqlFetch(
          GET_FEATURED_CATEGORY_PRODUCTS,
          {
            slug: categorySlug,
            first: 100,
            after,
          },
          { allowUnsupportedProductTypes: true }
        );

        const connection = data?.productCategory?.products;
        const pageProducts =
          connection?.nodes?.map(mapProduct) ?? [];

        featuredProducts.push(
          ...pageProducts.filter(
            (product: Product) => product.featured === true
          )
        );

        hasNextPage = Boolean(connection?.pageInfo?.hasNextPage);
        const nextCursor = connection?.pageInfo?.endCursor ?? undefined;

        if (!hasNextPage || !nextCursor || nextCursor === after) {
          break;
        }

        after = nextCursor;
      }

      if (featuredProducts.length >= first) {
        return featuredProducts.slice(0, first);
      }

      const childCategories = await this.getChildCategories(categorySlug);
      const childProducts = await Promise.all(
        childCategories.map((category) =>
          getFeaturedProductsForSlug(category.slug)
        )
      );

      const uniqueProducts = new Map<number, Product>();
      for (const product of [...featuredProducts, ...childProducts.flat()]) {
        if (!uniqueProducts.has(product.id)) {
          uniqueProducts.set(product.id, product);
        }
      }

      return [...uniqueProducts.values()].slice(0, first);
    };

    return getFeaturedProductsForSlug(slug);
  }

  async getBestSellingProducts(
    first = 10
  ) {
    const data: any =
      await graphqlFetch(
        GET_BEST_SELLING_PRODUCTS,
        {
          first,
        },
        { allowUnsupportedProductTypes: true }
      );

    return (
      data?.products?.nodes?.filter(Boolean).map(
        (node: any) =>
          mapProduct(node)
      ) ?? getStoreApiProducts({ orderby: "popularity", order: "desc" }, first)
    );
  }

  async getShopPage() {
    const data: any =
      await graphqlFetch(GET_SHOP_PAGE,
        {
          id: "7",
        });

    return {
      title: data?.page?.title ?? "Shop",
      description: data?.page?.content ?? "",
      image: {
        url:
          data?.page?.featuredImage?.node?.sourceUrl ?? "",
        alt:
          data?.page?.featuredImage?.node?.altText ?? "",
      },
    };
  }
async searchProducts(
  search: string
): Promise<Product[]> {
  const term = search.trim();

  if (!term) {
    return [];
  }

  const data = await graphqlFetch<{
    products: {
      nodes: any[];
    };
  }>(
    SEARCH_PRODUCTS,
    {
      search: term,
    },
    { allowUnsupportedProductTypes: true }
  );

  return (
    data.products?.nodes?.map(mapProduct) ??
    []
  );
}
  
}

export default new ProductService();
