import { describe, expect, it } from "vitest";
import en from "../../../messages/en.json";
import ar from "../../../messages/ar.json";
import de from "../../../messages/de.json";

function messageKeys(value: unknown, prefix = ""): string[] {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return prefix ? [prefix] : [];
  }

  return Object.entries(value as Record<string, unknown>).flatMap(
    ([key, child]) => messageKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

/** Every message that has placeholders such as {email}, with their names. */
function placeholders(value: unknown, prefix = ""): string[] {
  if (typeof value === "string") {
    const names = value.match(/\{\w+\}/g);
    return names ? [`${prefix}: ${names.sort().join(" ")}`] : [];
  }
  if (value === null || typeof value !== "object") return [];

  return Object.entries(value).flatMap(([key, child]) =>
    placeholders(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("message catalogs", () => {
  const englishKeys = messageKeys(en).sort();

  it.each([
    ["ar", ar],
    ["de", de],
  ] as const)("%s.json has the same keys as en.json", (_locale, messages) => {
    expect(messageKeys(messages).sort()).toEqual(englishKeys);
  });

  it.each([
    ["ar", ar],
    ["de", de],
  ] as const)("%s.json uses the same placeholders as en.json", (_locale, messages) => {
    expect(placeholders(messages).sort()).toEqual(placeholders(en).sort());
  });
});
