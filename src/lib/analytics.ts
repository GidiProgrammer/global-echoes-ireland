import { track } from "@vercel/analytics";
import { analyticsPathname, googlePageFields, isGaCollectionHostname } from "./analytics-path";
import { readCookieConsent } from "./cookie-consent";

type EventProps = Record<string, string | number | boolean | null>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export const GA_MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim() || "G-9J718MWMGV";

export function isGoogleAnalyticsConfigured() {
  return /^G-[A-Z0-9]+$/i.test(GA_MEASUREMENT_ID);
}

let gaConfigured = false;
let lastPagePath = "";

function canCollectGoogleAnalytics() {
  return (
    typeof window !== "undefined" &&
    isGoogleAnalyticsConfigured() &&
    isGaCollectionHostname(window.location.hostname) &&
    readCookieConsent()?.analytics === true
  );
}

function consentState(granted: boolean) {
  return {
    analytics_storage: granted ? "granted" : "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  };
}

function ensureGtagStub() {
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag() {
      // gtag.js reads the Arguments object, not a rest array.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }
}

/** Load GA4 only after consent on the production hostname. No automatic page_view. */
export function ensureGoogleAnalytics() {
  if (!canCollectGoogleAnalytics()) return false;
  ensureGtagStub();
  if (!gaConfigured) {
    window.gtag?.("consent", "default", consentState(true));
    window.gtag?.("js", new Date());
    window.gtag?.("config", GA_MEASUREMENT_ID, { send_page_view: false });
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
    document.head.appendChild(script);
    gaConfigured = true;
  } else {
    window.gtag?.("consent", "update", consentState(true));
  }
  return true;
}

function toGtagParams(props?: EventProps) {
  if (!props) return undefined;
  const next: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined) continue;
    next[key] = value;
  }
  return Object.keys(next).length ? next : undefined;
}

function sendGoogleEvent(name: string, props?: EventProps) {
  if (!ensureGoogleAnalytics()) return;
  const eventName = name.replace(/[^a-zA-Z0-9_]/g, "_").slice(0, 40);
  window.gtag?.("event", eventName, toGtagParams(props));
}

/** Cookie-less Vercel events always; Google only after consent on the canonical host. */
export function trackEvent(name: string, props?: EventProps) {
  if (typeof window === "undefined") return;
  try {
    track(name, props);
  } catch {
    // Analytics must never block the page.
  }
  try {
    sendGoogleEvent(name, props);
  } catch {
    // Analytics must never block the page.
  }
}

export function trackGooglePageview(pathname: string) {
  if (!ensureGoogleAnalytics()) return;
  const fields = googlePageFields({
    origin: window.location.origin,
    pathname,
    search: window.location.search,
  });
  if (lastPagePath === fields.page_path) return;
  lastPagePath = fields.page_path;
  window.gtag?.("event", "page_view", {
    page_path: fields.page_path,
    page_location: fields.page_location,
    page_title: document.title,
  });
}

/** Unlocks GA4 cookies after Accept. Page views are sent by the route listener. */
export function grantGoogleAnalyticsConsent() {
  ensureGoogleAnalytics();
}

export function denyGoogleAnalytics() {
  if (typeof window === "undefined" || !window.gtag) return;
  lastPagePath = "";
  window.gtag("consent", "update", consentState(false));
}

export { analyticsPathname };
