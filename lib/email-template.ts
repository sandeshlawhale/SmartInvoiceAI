export interface EmailTemplate {
  subject: string;
  body: string;
  reviewLink?: string;
  signature?: string;
}

/** Fills in the {{placeholders}} of the user's email template. */
export function fillEmailTemplate(template: EmailTemplate, values: Record<string, string>) {
  const { reviewLink, signature } = template;
  let subject = template.subject.replaceAll("{{reviewLink}}", reviewLink || "");
  let body = template.body.trim();
  if (signature) body += "\n\n" + signature;
  body = reviewLink
    ? body.replaceAll("{{reviewLink}}", reviewLink)
    : // Without a link, drop its line, and the sentence ending in ":" that leads to it
      body.replace(
        /[^.!?\n]*:[ \t]*\n\s*\{\{reviewLink\}\}[ \t]*$|^.*\{\{reviewLink\}\}.*$/gm,
        ""
      );

  Object.entries(values).forEach(([key, value]) => {
    subject = subject.replaceAll(key, value);
    body = body.replaceAll(key, value);
  });

  body = body.replace(/\n{3,}/g, "\n\n").trim();

  return { subject, body };
}
