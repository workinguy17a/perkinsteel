export async function graphqlFetch<T>(
  query: string,
  variables?: Record<string, unknown>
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
    throw new Error(json.errors[0].message);
  }

  return json.data;
}
