import { submitContactForm } from "@/lib/contactFormSubmission";

// Dedicated Product Enquiry Contact Form 7 post ID.
const PRODUCT_ENQUIRY_FORM_ID =
  process.env.PRODUCT_ENQUIRY_FORM_ID?.trim() || "12159";

export async function POST(request: Request) {
  return submitContactForm(request, PRODUCT_ENQUIRY_FORM_ID, {
    includePageUrl: true,
  });
}
