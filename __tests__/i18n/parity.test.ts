import en from "@/i18n/en.json";
import az from "@/i18n/az.json";

function collectLeafKeys(obj: Record<string, unknown>, prefix = ""): Array<[string, unknown]> {
  const entries: Array<[string, unknown]> = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      entries.push(...collectLeafKeys(value as Record<string, unknown>, path));
    } else {
      entries.push([path, value]);
    }
  }
  return entries;
}

describe("i18n EN / AZ parity", () => {
  it("has 100% identical nested translation keys and no blank strings", () => {
    const enLeaves = collectLeafKeys(en);
    const azLeaves = collectLeafKeys(az);

    const enKeys = enLeaves.map(([k]) => k).sort();
    const azKeys = azLeaves.map(([k]) => k).sort();

    expect(enKeys.length).toBeGreaterThan(50);
    expect(azKeys).toEqual(enKeys);

    for (const [k, v] of enLeaves) {
      expect(typeof v).toBe("string");
      expect(String(v).trim().length).toBeGreaterThan(0);
      expect(k.length).toBeGreaterThan(0);
    }
    for (const [, v] of azLeaves) {
      expect(typeof v).toBe("string");
      expect(String(v).trim().length).toBeGreaterThan(0);
    }
  });
});
