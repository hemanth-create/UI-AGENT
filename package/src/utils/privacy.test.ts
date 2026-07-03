import { describe, expect, it } from "vitest";
import {
  DEFAULT_PRIVACY_OPTIONS,
  isLoopbackUrl,
  isSensitiveElement,
  redactAnnotation,
  resolvePrivacyOptions,
} from "./privacy";
import type { Annotation } from "../types";

describe("privacy utilities", () => {
  it("accepts only HTTP loopback endpoints", () => {
    expect(isLoopbackUrl("http://localhost:4747")).toBe(true);
    expect(isLoopbackUrl("http://127.0.0.1:4747")).toBe(true);
    expect(isLoopbackUrl("http://[::1]:4747")).toBe(true);

    expect(isLoopbackUrl("https://localhost:4747")).toBe(false);
    expect(isLoopbackUrl("http://192.168.1.20:4747")).toBe(false);
    expect(isLoopbackUrl("http://example.com")).toBe(false);
    expect(isLoopbackUrl("")).toBe(false);
  });

  it("detects sensitive elements and ancestors", () => {
    const wrapper = document.createElement("div");
    wrapper.setAttribute("data-sensitive", "true");
    const child = document.createElement("button");
    wrapper.appendChild(child);

    expect(isSensitiveElement(document.createElement("input"))).toBe(true);
    expect(isSensitiveElement(child)).toBe(true);
    expect(isSensitiveElement(document.createElement("button"))).toBe(false);
  });

  it("redacts content-bearing annotation fields by default", () => {
    const annotation: Annotation = {
      id: "a1",
      x: 10,
      y: 20,
      comment: "fix this",
      element: "button",
      elementPath: "main > button",
      timestamp: Date.now(),
      selectedText: "secret",
      nearbyText: "nearby secret",
      nearbyElements: "other secret",
      computedStyles: "color: red",
      accessibility: "name: private",
      fullPath: "html > body > main > button",
      sourceFile: "src/Button.tsx:10",
      reactComponents: "<Button>",
    };

    const redacted = redactAnnotation(annotation);

    expect(redacted.selectedText).toBeUndefined();
    expect(redacted.nearbyText).toBeUndefined();
    expect(redacted.nearbyElements).toBeUndefined();
    expect(redacted.computedStyles).toBeUndefined();
    expect(redacted.accessibility).toBeUndefined();
    expect(redacted.fullPath).toBeUndefined();
    expect(redacted.sourceFile).toBe("src/Button.tsx:10");
    expect(redacted.reactComponents).toBe("<Button>");
  });

  it("keeps sensitive element content redacted even when toggles are enabled", () => {
    const privacy = resolvePrivacyOptions({
      captureSelectedText: true,
      captureNearbyText: true,
      captureComputedStyles: true,
      captureAccessibility: true,
    });

    const redacted = redactAnnotation(
      {
        selectedText: "secret",
        nearbyText: "secret",
        computedStyles: "secret",
        accessibility: "secret",
      },
      privacy,
      true
    );

    expect(redacted.selectedText).toBeUndefined();
    expect(redacted.nearbyText).toBeUndefined();
    expect(redacted.computedStyles).toBeUndefined();
    expect(redacted.accessibility).toBeUndefined();
  });

  it("defaults browser annotation storage to session", () => {
    expect(DEFAULT_PRIVACY_OPTIONS.storage).toBe("session");
  });
});
