import { expect, it } from "vitest";
import { labsReturn, validateLabsReturn } from "../src/labs";

const page = "https://www.treydmarktech.com/labs";

it("requires both a configured portfolio build and an explicit Labs visit", () => {
  expect(labsReturn(validateLabsReturn(), "?from=labs")).toBeNull();
  expect(labsReturn(page, "")).toBeNull();
  expect(labsReturn(page, "?from=labs&from=other")).toBeNull();
  expect(labsReturn(validateLabsReturn(page), "?from=labs&return=https://example.org")).toBe(page);
});

it.each(["/labs", "http://localhost:3000/labs", page + "/other", page + "?next=foo"])(
  "rejects an unapproved portfolio destination %s", (url) => {
    expect(() => validateLabsReturn(url)).toThrow("AVA_LABS_RETURN_URL");
    expect(labsReturn(url, "?from=labs")).toBeNull();
  });
