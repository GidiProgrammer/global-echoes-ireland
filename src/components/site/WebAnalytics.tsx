import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { analyticsPathname, trackEvent, trackGooglePageview } from "@/lib/analytics";
import { isGaCollectionHostname } from "@/lib/analytics-path";
import { CONSENT_EVENT, readCookieConsent } from "@/lib/cookie-consent";

function pathnameOnlyUrl(url: string) {
  try {
    return new URL(url, "https://www.globalechoesireland.ie").pathname;
  } catch {
    return analyticsPathname(url);
  }
}

export function WebAnalytics() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [collecting, setCollecting] = useState(false);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const el = target.closest<HTMLElement>("[data-analytics]");
      if (!el?.dataset.analytics) return;

      const props: Record<string, string> = {};
      if (el.dataset.analyticsPlace) props.place = el.dataset.analyticsPlace;
      if (el.dataset.analyticsLabel) props.label = el.dataset.analyticsLabel;
      trackEvent(el.dataset.analytics, props);
    };

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    const syncGoogle = () => {
      setCollecting(
        readCookieConsent()?.analytics === true && isGaCollectionHostname(window.location.hostname),
      );
    };
    syncGoogle();
    window.addEventListener(CONSENT_EVENT, syncGoogle);
    return () => window.removeEventListener(CONSENT_EVENT, syncGoogle);
  }, []);

  useEffect(() => {
    if (!collecting) return;
    if (pathname.startsWith("/api/")) return;
    trackGooglePageview(pathname);
  }, [collecting, pathname]);

  return (
    <>
      <Analytics
        path={pathname}
        route={pathname}
        beforeSend={(event) => {
          const path = pathnameOnlyUrl(event.url);
          if (event.type === "pageview" && path.startsWith("/api/")) return null;
          return { ...event, url: path };
        }}
      />
      <SpeedInsights route={pathname} />
    </>
  );
}
