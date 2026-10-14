import assert from "node:assert/strict";
import test from "node:test";
import { analyticsPathname, googlePageFields, isGaCollectionHostname } from "./analytics-path.ts";

test("GA4 collection is limited to the canonical hostname", () => {
  assert.equal(isGaCollectionHostname("www.globalechoesireland.ie"), true);
  assert.equal(isGaCollectionHostname("globalechoesireland.ie"), false);
  assert.equal(isGaCollectionHostname("localhost"), false);
  assert.equal(isGaCollectionHostname("global-echoes-ireland.vercel.app"), false);
  assert.equal(isGaCollectionHostname("global-echoes-ireland-git-preview.vercel.app"), false);
});

test("analytics paths drop query strings and fragments", () => {
  assert.equal(analyticsPathname("/services"), "/services");
  assert.equal(analyticsPathname("/?fbclid=IwAR0&utm_source=facebook"), "/");
  assert.equal(analyticsPathname("/contact?interest=Taster%20session#form"), "/contact");
  assert.equal(analyticsPathname("/%3Ffbclid%3Dabc"), "/%3Ffbclid%3Dabc");
});

test("page_location keeps UTM parameters and page_path does not", () => {
  const fields = googlePageFields({
    origin: "https://www.globalechoesireland.ie",
    pathname: "/services",
    search: "?utm_source=newsletter&utm_medium=email&fbclid=abc",
  });
  assert.equal(fields.page_path, "/services");
  assert.equal(
    fields.page_location,
    "https://www.globalechoesireland.ie/services?utm_source=newsletter&utm_medium=email&fbclid=abc",
  );
});
