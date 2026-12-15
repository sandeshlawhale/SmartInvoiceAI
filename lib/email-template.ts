export interface EmailTemplate {
  subject: string;
  body: string;
  reviewLink?: string;
  signature?: string;
}

/** Fills in the {{placeholders}} of the user's email template. */
export function fillEmailTemplate(template: EmailTemplate, values: Record<string, string>) {
  const { reviewLink, signature } = template;
  let subject = template.subject;
  let body = reviewLink
    ? template.body.replaceAll("{{reviewLink}}", reviewLink)
    : // Without a link, drop the whole line that asks for a review
      template.body.replace(/^.*\{\{reviewLink\}\}.*$/gm, "");

  Object.entries(values).forEach(([key, value]) => {
    subject = subject.replaceAll(key, value);
    body = body.replaceAll(key, value);
  });

  body = body.replace(/\n{3,}/g, "\n\n").trim();
  if (signature) body += "\n\n" + signature;

  return { subject, body };
}
