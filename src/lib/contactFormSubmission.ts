import { NextResponse } from "next/server";

const WORDPRESS_URL =
  process.env.WORDPRESS_URL || "https://admin.perkinssteel.com";

export async function submitContactForm(
  request: Request,
  formId: string,
  { includePageUrl = false }: { includePageUrl?: boolean } = {}
) {
  try {
    const formData = await request.formData();

    if (includePageUrl) {
      const submittedPageUrl = formData.get("_url");
      const originHeader = request.headers.get("origin");

      if (typeof submittedPageUrl === "string" && originHeader) {
        try {
          const pageUrl = new URL(submittedPageUrl);
          const requestOrigin = new URL(originHeader).origin;

          if (pageUrl.origin === requestOrigin) {
            formData.set("_url", pageUrl.toString());
          } else {
            formData.delete("_url");
          }
        } catch {
          formData.delete("_url");
        }
      } else {
        formData.delete("_url");
      }
    }

    if (!/^\d+$/.test(formId)) {
      return NextResponse.json(
        {
          status: "configuration_error",
          message:
            "The contact form is not configured. Please contact us by email.",
        },
        { status: 503 }
      );
    }

    // Contact Form 7 requires a valid unit tag, even for API submissions.
    formData.set("_wpcf7", formId);
    formData.set("_wpcf7_unit_tag", `wpcf7-f${formId}-p0-o1`);
    formData.set("_wpcf7_container_post", "0");

    const response = await fetch(
      `${WORDPRESS_URL}/wp-json/contact-form-7/v1/contact-forms/${formId}/feedback`,
      {
        method: "POST",
        headers: { Accept: "application/json" },
        body: formData,
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      }
    );

    const responseText = await response.text();
    let data: unknown;
    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error(
        "WordPress returned an unreadable response. Please try again later."
      );
    }

    return NextResponse.json(data, {
      status: response.ok ? 200 : response.status,
    });
  } catch (error) {
    console.error("Contact Form 7 error:", error);

    return NextResponse.json(
      {
        status: "error",
        message: "Unable to send your message. Please try again.",
      },
      { status: 500 }
    );
  }
}
