// The low-kms warning, worked out in code because the model gets the sum
// wrong both ways (Dec 2026): it praised a 2011 Corolla on 68,000km (about
// 4,500 a year) and put "Unverified Low Mileage" on a 2004 RX-8 on 218,000km.
// No imports, so `node --test` can load it directly.

const LOW_KM_PER_YEAR = 5_000;
// Below this age, low kms is ordinary: demos, second cars, last year's model
const MIN_AGE_YEARS = 5;
// Under this, an older car's reading is more likely "190" for 190,000
const MIN_KM = 1_000;

export function parseKm(mileage: unknown): number | null {
  const m = /(\d[\d,\s]*(?:\.\d+)?)\s*(k(?![a-z]))?\s*(mi\b|miles?\b)?/i.exec(String(mileage ?? ""));
  if (!m) return null;
  let km = Number(m[1].replace(/[,\s]/g, ""));
  if (m[2]) km *= 1_000;
  if (m[3]) km *= 1.60934;
  return km >= MIN_KM ? Math.round(km) : null;
}

// Null when the year or kms can't be read, or the car is too new to judge
export function kmPerYear(year: unknown, mileage: unknown, currentYear: number): number | null {
  const built = Number(/\b(?:19|20)\d{2}\b/.exec(String(year ?? ""))?.[0]);
  const km = parseKm(mileage);
  if (!built || km === null || currentYear - built < MIN_AGE_YEARS) return null;
  return km / (currentYear - built);
}

// Title only: the missing-history flag talks about odometer fraud in its
// explanation, and "Odometer Discrepancy" can rest on more than low kms
const LOW_KM_TITLE = /\blow\b.*\b(mileage|odometer|kms?|kilomet\w+)\b/i;
const KM_TITLE = /\b(mileage|odometer|kms?|kilomet\w+)\b/i;
const KM_QUESTION = /\b(mileage|odometer|kms|kilomet\w+|auction sheet)\b/i;

type Flag = { flag?: string; explanation?: string; confidence?: string };
type Checked = {
  vehicle?: { year?: unknown; mileage?: unknown };
  redFlags?: Flag[];
  questionsToAsk?: string[];
};

// Adds the low-kms flag (and a question asking for proof) when the sum says
// so, and drops the model's own one when it doesn't
export function fixMileage<T extends Checked>(result: T, currentYear: number): T {
  const { year, mileage } = result.vehicle ?? {};
  const perYear = kmPerYear(year, mileage, currentYear);
  if (perYear === null) return result;

  const flags = Array.isArray(result.redFlags) ? result.redFlags : [];
  if (perYear >= LOW_KM_PER_YEAR) {
    return { ...result, redFlags: flags.filter((f) => !LOW_KM_TITLE.test(f.flag ?? "")) };
  }

  const questions = Array.isArray(result.questionsToAsk) ? result.questionsToAsk : [];
  const km = parseKm(mileage)!;
  const age = Math.round(km / perYear);
  const rounded = Math.round(perYear / 100) * 100;
  return {
    ...result,
    redFlags: flags.some((f) => KM_TITLE.test(f.flag ?? "")) ? flags : [...flags, {
      flag: "Unverified Low Mileage",
      explanation: `${km.toLocaleString("en-NZ")}km over ${age} years is about ${rounded.toLocaleString("en-NZ")}km a year, well under normal, so get proof of the kms before paying extra for them.`,
      confidence: "confirmed",
    }],
    questionsToAsk: questions.some((q) => KM_QUESTION.test(String(q))) ? questions
      : [...questions, "Do you have service records or old WOF sheets that back up the kms?"],
  };
}
