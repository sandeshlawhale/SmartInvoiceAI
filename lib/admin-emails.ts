/**
 * Who is an admin. Kept free of database code, so the middleware can use it.
 *
 * ADMIN_EMAILS in .env lists the admin emails, separated by commas. Being on the
 * list is not enough: the account must also have proved it owns that email
 * (signed in with Google), or anyone could register the address with a password.
 */

/** Emails are stored lowercase, so they are compared that way. */
export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function adminEmails() {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map(normalizeEmail)
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined) {
  return !!email && adminEmails().includes(normalizeEmail(email));
}

export function isAdmin(user: { email?: string | null; verified?: boolean | null }) {
  return user.verified === true && isAdminEmail(user.email);
}
