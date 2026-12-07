// Questions every buyer should ask, added in code because the prompt asks
// the model for car-specific questions and it skips general ones:
// - "cambelt done" with no receipt mentioned: ask for the receipt
// - any private sale: ask about money owing (a finance company can
//   repossess from the new owner; registered dealers must disclose it)
// Tested Dec 2026: a 2016 Hilux private sale got no money-owing question.
// No imports, so `node --test` can load it directly.

const BELT = /\b(cam\s*belt|timing\s*belt)s?\b/i;
const DONE = /\b(done|replaced|changed|new|renewed|fitted|swapped)\b/i;
const PROOF = /\b(receipts?|invoices?|proof|paperwork|documented|on file)\b/i;

// The seller's own word for the belt, when they say the job's been done
// and don't mention any proof; null otherwise
export function beltClaim(listingText: string): "cambelt" | "timing belt" | null {
  for (const sentence of listingText.split(/[.!?\n]+/)) {
    const belt = BELT.exec(sentence);
    if (!belt || !DONE.test(sentence) || /\bdue\b/i.test(sentence)) continue;
    if (PROOF.test(listingText)) return null;
    return /timing/i.test(belt[1]) ? "timing belt" : "cambelt";
  }
  return null;
}

// Questions get copied straight into a message to the seller, so they're
// worded to the seller only: no advice to the buyer in them
const MONEY_OWING = "Is there any finance or money owing on the car?";

export function addBuyerQuestions({
  questions,
  listingText,
  label,
}: {
  questions: string[];
  listingText: string;
  label: string;
}): string[] {
  const asked = questions.join(" ");
  const extra: string[] = [];
  const belt = beltClaim(listingText);
  if (belt && !/receipt|invoice|proof/i.test(asked)) {
    extra.push(`Can you send a photo of the receipt for the ${belt}?`);
  }
  if (label !== "Dealer / Trade Listing" && !/owing|PPSR|finance|security interest/i.test(asked)) {
    extra.push(MONEY_OWING);
  }
  return [...extra, ...questions];
}
