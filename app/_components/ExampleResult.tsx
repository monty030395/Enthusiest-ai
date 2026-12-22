import { Card, SectionLabel } from "./ui";
import { V_AMBER, V_GREEN } from "./badges";

// What a check gives you, for first-time visitors who have no listing handy.
// The listing is one we wrote; the car, flag, price call and questions are
// quoted from the check Motormind ran on it. Keep them verbatim if you swap it.
const EXAMPLE = {
  car: "2010 BMW 320i",
  details: "149,000km · $7,990 ono",
  flag: "Check Engine Light",
  flagDetail:
    "The intermittent check engine light could indicate a more serious issue than just a sensor — a diagnostic scan is essential.",
  price: "Fair",
  priceDetail:
    "The price is reasonable for an E90 320i with this mileage, assuming the check engine light is not a serious issue.",
  questions: [
    "Has the check engine light been diagnosed with a scan tool?",
    "Is there any finance or money owing on the car?",
  ],
};

export default function ExampleResult() {
  return (
    <Card className="p-5">
      <SectionLabel>Example result</SectionLabel>
      <h3 className="font-display text-lg font-bold text-ink leading-tight">{EXAMPLE.car}</h3>
      <p className="font-mono text-xs text-ink-muted mt-1">{EXAMPLE.details}</p>

      <dl className="mt-4 space-y-4 text-sm leading-relaxed">
        <div>
          <dt className="font-semibold" style={{ color: V_AMBER.text }}>Red flag: {EXAMPLE.flag}</dt>
          <dd className="text-ink-muted">{EXAMPLE.flagDetail}</dd>
        </div>
        <div>
          <dt className="font-semibold" style={{ color: V_GREEN.text }}>Price: {EXAMPLE.price}</dt>
          <dd className="text-ink-muted">{EXAMPLE.priceDetail}</dd>
        </div>
        <div>
          <dt className="font-semibold text-ink">Ask the seller</dt>
          {EXAMPLE.questions.map((q) => (
            <dd key={q} className="mt-1 text-ink-muted">{q}</dd>
          ))}
        </div>
      </dl>

      <p className="mt-4 text-xs text-ink-faint leading-relaxed">
        Part of a real Motormind check, run on a listing we made up.
      </p>
    </Card>
  );
}
