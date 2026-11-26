/**
 * Stops other websites from showing this app inside their own page (a common way to clone a site).
 * Real protection also needs the hosting header in public/_headers. This is the fallback for hosts that ignore it.
 * Browsers cannot stop someone from saving what they download, so this only blocks embedding.
 */
const ALLOWED_PARENTS = [/(^|\.)lovable\.dev$/, /(^|\.)lovable\.app$/, /(^|\.)lovableproject\.com$/, /^localhost$/, /^127\.0\.0\.1$/];

const hostOf = (value: string): string | null => {
  try {
    return new URL(value).hostname;
  } catch {
    return null;
  }
};

export const blockForeignEmbedding = (): void => {
  if (typeof window === "undefined" || window.top === window.self) return;
  const ancestors = Array.from(window.location.ancestorOrigins ?? []);
  const parents = ancestors.length ? ancestors : [document.referrer];
  const trusted = parents.every((origin) => {
    const host = origin ? hostOf(origin) : null;
    return host !== null && (host === window.location.hostname || ALLOWED_PARENTS.some((rule) => rule.test(host)));
  });
  if (trusted) return;
  document.documentElement.innerHTML = "";
  try {
    window.top!.location.href = window.self.location.href;
  } catch {
    /* the browser refused: the page stays blank, which is the goal */
  }
};
