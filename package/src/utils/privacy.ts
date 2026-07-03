import type { Annotation, PrivacyOptions } from "../types";

export const DEFAULT_SENSITIVE_SELECTORS = [
  "input",
  "textarea",
  "select",
  "[contenteditable]",
  "[contenteditable='true']",
  "[data-sensitive]",
  "[data-private]",
  "[aria-sensitive='true']",
  "input[type='password']",
  "input[type='email']",
  "input[type='tel']",
  "input[type='number']",
  "input[type='search']",
];

export const DEFAULT_PRIVACY_OPTIONS: PrivacyOptions = {
  enabled: true,
  storage: "session",
  captureSelectedText: false,
  captureNearbyText: false,
  captureComputedStyles: false,
  captureAccessibility: false,
  captureSourceFile: true,
  captureReactComponents: true,
  sensitiveSelectors: DEFAULT_SENSITIVE_SELECTORS,
};

export function resolvePrivacyOptions(
  options?: Partial<PrivacyOptions>
): PrivacyOptions {
  return {
    ...DEFAULT_PRIVACY_OPTIONS,
    ...options,
    sensitiveSelectors:
      options?.sensitiveSelectors && options.sensitiveSelectors.length > 0
        ? [...DEFAULT_SENSITIVE_SELECTORS, ...options.sensitiveSelectors]
        : DEFAULT_SENSITIVE_SELECTORS,
  };
}

export function isLoopbackUrl(value: string): boolean {
  if (!value.trim()) return false;
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    return (
      url.protocol === "http:" &&
      (hostname === "localhost" ||
        hostname === "127.0.0.1" ||
        hostname === "::1" ||
        hostname === "[::1]")
    );
  } catch {
    return false;
  }
}

export function getLoopbackEndpoint(value?: string): string | undefined {
  if (!value || !isLoopbackUrl(value)) return undefined;
  return value.replace(/\/+$/, "");
}

export function isSensitiveElement(
  element: Element | null | undefined,
  selectors: string[] = DEFAULT_SENSITIVE_SELECTORS
): boolean {
  if (!element) return false;
  return selectors.some((selector) => {
    try {
      return element.matches(selector) || !!element.closest(selector);
    } catch {
      return false;
    }
  });
}

export function redactAnnotation<T extends Partial<Annotation>>(
  annotation: T,
  privacy: PrivacyOptions = DEFAULT_PRIVACY_OPTIONS,
  forceSensitive = false
): T {
  if (!privacy.enabled) return { ...annotation };

  const redacted = { ...annotation };
  const contentAllowed = !forceSensitive;

  if (!contentAllowed || !privacy.captureSelectedText) {
    delete redacted.selectedText;
  }
  if (!contentAllowed || !privacy.captureNearbyText) {
    delete redacted.nearbyText;
    delete redacted.nearbyElements;
    if (redacted.placement) {
      redacted.placement = { ...redacted.placement };
      delete redacted.placement.text;
    }
  }
  if (!contentAllowed || !privacy.captureComputedStyles) {
    delete redacted.computedStyles;
    delete (redacted as { computedStylesObj?: unknown }).computedStylesObj;
  }
  if (!contentAllowed || !privacy.captureAccessibility) {
    delete redacted.accessibility;
  }
  if (!privacy.captureSourceFile) {
    delete redacted.sourceFile;
  }
  if (!privacy.captureReactComponents) {
    delete redacted.reactComponents;
  }

  delete redacted.fullPath;
  return redacted;
}

export function redactAnnotations<T extends Partial<Annotation>>(
  annotations: T[],
  privacy: PrivacyOptions = DEFAULT_PRIVACY_OPTIONS
): T[] {
  return annotations.map((annotation) => redactAnnotation(annotation, privacy));
}
