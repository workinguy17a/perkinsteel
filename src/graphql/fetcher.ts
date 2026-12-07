export async function graphqlFetch<T>(
  query: string,
  variables?: Record<string, unknown>,
  options: { allowUnsupportedProductTypes?: boolean } = {}
): Promise<T> {
  const response = await fetch(
    process.env.NEXT_PUBLIC_GRAPHQL_ENDPOINT!,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query,
        variables,
      }),
      // Catalog and CMS content can be briefly cached between navigations.
      // Keep this helper limited to public GraphQL reads; transactional data
      // uses dedicated no-store endpoints instead.
      next: { revalidate: 60, tags: ["woocommerce-catalog"] },
    }
  );

  const json = await response.json();

  if (json.errors) {
    const unsupportedProductTypeErrors = json.errors.every(
      (error: { message?: string }) =>
        error.message?.includes(
          "not supported by the core GraphQL for eCommerce schema"
        )
    );

    if (
      options.allowUnsupportedProductTypes &&
      unsupportedProductTypeErrors &&
      json.data
    ) {
      return removeNullArrayEntries(json.data) as T;
    }

    throw new Error(json.errors[0].message);
  }

  return json.data;
}

function removeNullArrayEntries(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== null)
      .map(removeNullArrayEntries);
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        removeNullArrayEntries(item),
      ])
    );
  }

  return value;
}
