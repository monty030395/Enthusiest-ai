// A price that's too low to trust had no label of its own: "Underpriced" is
// shown in green as good news, so the model reached for "Overpriced", the
// only bad one (a $9,900 2017 Hilux, Dec 2026). It now has its own label,
// and the label is corrected here if the reason says so and it doesn't.
// No imports, so `node --test` can load it directly.

export const SUSPICIOUSLY_CHEAP = "Suspiciously Cheap";

const TOO = "(?:suspiciously|unusually|unrealistically|implausibly|abnormally|too)";
const PRICE = "(?:price|asking|priced|\\$[\\d,]+)";
// Kept tight around the word "price", so "suspiciously low mileage" and
// "isn't suspiciously low" don't count
const PATTERNS = [
  new RegExp(`${PRICE}(?: tag)?(?: (?:of|for) [^.,;]{1,40}?)?(?: (?:is|looks|seems|feels|being))? ${TOO} (?:low|cheap)(?![^.;]{0,20}\\b(?:mileage|odometer|kms?)\\b)`, "i"),
  new RegExp(`(?<!not |n't )\\b${TOO} low[- ](?:asking )?priced?\\b`, "i"),
  /(?<!not |n't )\bsuspiciously cheap\b/i,
  new RegExp(`${PRICE}(?: (?:is|looks|seems|feels))? too good to be true`, "i"),
];

export function fixPriceLabel(assessment: string, reason: string): string {
  if (assessment === "No Price Listed") return assessment;
  return PATTERNS.some((p) => p.test(reason)) ? SUSPICIOUSLY_CHEAP : assessment;
}
