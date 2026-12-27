/**
 * Single, guarded entry point for service-worker registration.
 * The worker is only allowed in the real published app — never in dev,
 * never inside the Lovable preview iframe, and never with ?sw=off.
 */
const SW_URL = "/sw.js";

const isRefusedContext = () => {
  if (!import.meta.env.PROD) return true;
  if (typeof window === "undefined") return true;
  if (window.location.protocol === "file:") return true; // the single-file copy opened from disk
  if (window.self !== window.top) return true;

  const { hostname, search } = window.location;
  if (new URLSearchParams(search).has("sw") && new URLSearchParams(search).get("sw") === "off") return true;
  if (hostname.startsWith("id-preview--") || hostname.startsWith("preview--")) return true;
  if (hostname === "lovableproject.com" || hostname.endsWith(".lovableproject.com")) return true;
  if (hostname === "lovableproject-dev.com" || hostname.endsWith(".lovableproject-dev.com")) return true;
  if (hostname === "beta.lovable.dev" || hostname.endsWith(".beta.lovable.dev")) return true;
  return false;
};

const unregisterAppWorkers = async () => {
  if (!("serviceWorker" in navigator)) return;
  const registrations = await navigator.serviceWorker.getRegistrations().catch(() => []);
  await Promise.allSettled(
    registrations
      .filter((registration) => {
        const url = registration.active?.scriptURL || registration.installing?.scriptURL || "";
        return url.endsWith(SW_URL);
      })
      .map((registration) => registration.unregister()),
  );
};

export const registerServiceWorker = () => {
  if (!("serviceWorker" in navigator)) return;

  if (isRefusedContext()) {
    void unregisterAppWorkers();
    return;
  }

  window.addEventListener("load", () => {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloading = false;

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController || reloading) return;
      reloading = true;
      window.location.reload();
    });

    void navigator.serviceWorker
      .register(SW_URL, { scope: "/" })
      .then((registration) => {
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState !== "visible") return;
          void registration.update().catch(() => {
            /* update checks are best-effort */
          });
        });
      })
      .catch(() => {
        /* offline support is best-effort */
      });
  });
};
