// "JDM Import" means a Japanese-brand car built for the Japanese market. The
// model sometimes uses it for any car that came in from Japan (a BMW 735i
// tagged JDM, spotted Dec 2026), and the prompt rule alone didn't stop it,
// so the tag is corrected here: a non-Japanese make becomes "Grey Import".
// No imports, so `node --test` can load it directly.

const JAPANESE_MAKES = [
  "toyota", "nissan", "honda", "mazda", "subaru", "mitsubishi", "suzuki",
  "daihatsu", "lexus", "isuzu", "infiniti", "acura", "datsun", "mitsuoka",
  "hino", "eunos", "efini", "scion",
];

export function isJapaneseMake(make: string): boolean {
  const m = make.trim().toLowerCase();
  return JAPANESE_MAKES.some((j) => m === j || m.startsWith(j + " "));
}

export function fixImportStatus(status: string, make: string): string {
  if (status !== "JDM Import" || !make.trim()) return status;
  return isJapaneseMake(make) ? status : "Grey Import";
}

// Swaps "JDM import(s)" (and "JDM/grey import") for "grey import(s)" in
// every string of a result, capitalised at the start of a sentence. Only
// called once the tag has been corrected, so a real JDM car's text is never
// touched.
export function rewordJdm<T>(value: T): T {
  if (typeof value === "string") {
    return value.replace(
      /\bJDM(?:\s*\/\s*grey)?\s+import(s?)\b/gi,
      (_match, plural: string, offset: number, text: string) => {
        const sentenceStart = offset === 0 || /[.!?]\s+$/.test(text.slice(0, offset));
        return (sentenceStart ? "Grey import" : "grey import") + plural;
      },
    ) as T;
  }
  if (Array.isArray(value)) return value.map((v) => rewordJdm(v)) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = rewordJdm(v);
    return out as T;
  }
  return value;
}
