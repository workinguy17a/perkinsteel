import { submitContactForm } from "@/lib/contactFormSubmission";

// Contact Us form's WordPress Contact Form 7 post ID.
const CONTACT_FORM_ID = process.env.CONTACT_FORM_7_ID?.trim() || "262";

export async function POST(request: Request) {
  return submitContactForm(request, CONTACT_FORM_ID);
}
