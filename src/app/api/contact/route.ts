import { NextResponse } from "next/server";

const WORDPRESS_URL =
  process.env.WORDPRESS_URL || "https://admin.perkinssteel.com";

// Contact Form 7 exposes a hash in the shortcode, but its REST feedback
// endpoint is registered against the numeric WordPress post ID.
const CF7_FORM_ID = process.env.CONTACT_FORM_7_ID?.trim() || "262";

export async function POST(
  request: Request
) {
  try {
    const formData =
      await request.formData();

    if (!/^\d+$/.test(CF7_FORM_ID)) {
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
    formData.set("_wpcf7", CF7_FORM_ID);
    formData.set("_wpcf7_unit_tag", `wpcf7-f${CF7_FORM_ID}-p0-o1`);
    formData.set("_wpcf7_container_post", "0");

    const response = await fetch(
      `${WORDPRESS_URL}/wp-json/contact-form-7/v1/contact-forms/${CF7_FORM_ID}/feedback`,
      {
        method: "POST",
        headers: { Accept: "application/json" },
        body: formData,
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      }
    );

    const responseText = await response.text();
    let data: any;
    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error(
        "WordPress returned an unreadable response. Please try again later."
      );
    }

    return NextResponse.json(
      data,
      {
        status: response.ok
          ? 200
          : response.status,
      }
    );
  } catch (error) {
    console.error(
      "Contact Form 7 error:",
      error
    );

    return NextResponse.json(
      {
        status: "error",
        message:
          "Unable to send your message. Please try again.",
      },
      {
        status: 500,
      }
    );
  }
}
