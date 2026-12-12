import fs from "fs";
import path from "path";

function walkFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

describe("FR-08 / NFR-08 Compliance: No online card payment SDKs or card inputs", () => {
  it("contains zero online payment card SDKs in package.json", () => {
    const pkgPath = path.resolve(process.cwd(), "package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const allDeps = [
      ...Object.keys(pkg.dependencies ?? {}),
      ...Object.keys(pkg.devDependencies ?? {}),
    ];
    const forbiddenSdks = [
      "stripe",
      "paypal",
      "braintree",
      "square",
      "adyen",
      "checkout",
      "card-input",
      "credit-card",
      "iyzico",
      "kapital",
    ];
    for (const dep of allDeps) {
      for (const sdk of forbiddenSdks) {
        expect(dep.toLowerCase()).not.toContain(sdk);
      }
    }
  });

  it("contains zero credit card number, CVV, CVC, expiry, or IBAN input fields in src/", () => {
    const srcRoot = path.resolve(process.cwd(), "src");
    const sourceFiles = walkFiles(srcRoot);
    expect(sourceFiles.length).toBeGreaterThan(20);

    const forbiddenPatterns = [
      /\bcard_?number\b/i,
      /\bcredit_?card_?number\b/i,
      /\bcvv\b/i,
      /\bcvc\b/i,
      /\bcard_?expiry\b/i,
      /\bexpiry_?(month|year)\b/i,
      /\biban\b/i,
      /\bCardField\b/,
      /\bCardForm\b/,
    ];

    for (const file of sourceFiles) {
      const content = fs.readFileSync(file, "utf8");
      for (const pattern of forbiddenPatterns) {
        expect({ file, match: pattern.test(content) }).toEqual({
          file,
          match: false,
        });
      }
    }
  });
});
