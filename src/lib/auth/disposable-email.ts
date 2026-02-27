const DISPOSABLE_DOMAINS = new Set(
  [
    "10minutemail.com",
    "10minutemail.net",
    "guerrillamail.com",
    "guerrillamailblock.com",
    "guerrillamail.biz",
    "guerrillamail.de",
    "guerrillamail.org",
    "mailinator.com",
    "yopmail.com",
    "yopmail.fr",
    "yopmail.net",
    "tempmail.com",
    "temp-mail.org",
    "tempmailo.com",
    "dispostable.com",
    "maildrop.cc",
    "sharklasers.com",
    "grr.la",
    "spam4.me",
    "getairmail.com",
    "mailnesia.com",
    "moakt.com",
    "mytemp.email",
    "throwawaymail.com",
    "emailondeck.com",
    "fakemail.net",
    "fakeinbox.com",
    "tmpmail.org",
    "tmpbox.net",
    "trashmail.com",
    "trashmail.de",
    "spamgourmet.com",
    "mintemail.com",
    "mailcatch.com",
    "mailmetrash.com",
    "mail-temporaire.fr",
    "mailpoof.com",
    "mailnull.com",
    "incognitomail.com",
    "tempr.email",
    "nada.email",
    "inboxbear.com",
    "burnermail.io",
    "dropmail.me",
    "dropmail.org",
    "byom.de",
    "anonymbox.com",
    "jetable.org",
    "mailinator2.com",
    "mailinator.net",
    "mailinator.org",
    "spambox.us",
    "spambox.xyz",
    "trashmail.ws",
    "trashmail.net",
  ].map((d) => d.toLowerCase())
);

export function getEmailDomain(email: string): string {
  const parts = String(email || "").toLowerCase().trim().split("@");
  if (parts.length !== 2) return "";
  return parts[1];
}

export function isDisposableEmail(email: string): boolean {
  const domain = getEmailDomain(email);
  if (!domain) return false;
  if (DISPOSABLE_DOMAINS.has(domain)) return true;

  // Block subdomains of disposable providers.
  for (const blocked of DISPOSABLE_DOMAINS) {
    if (domain.endsWith(`.${blocked}`)) return true;
  }
  return false;
}

