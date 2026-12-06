// "How did we do?" feedback — shared types and validation. No imports, so
// `node --test` can load this file directly.
//
// Privacy rule (see the privacy page): a stored item holds only these
// fields. Never the listing, screenshots, IP address or anything that
// identifies the person — which is why the result is built field by field
// instead of spreading whatever the client sent.

export const FEEDBACK_MAX_TEXT = 500;
export const FEEDBACK_TTL_DAYS = 30;
export const FEEDBACK_PREFIX = "feedback/";

const VEHICLE_FIELD_MAX = 60;

export type FeedbackRating = "up" | "down";

export type FeedbackInput = {
  rating: FeedbackRating;
  text: string; // "" when none
  mode: "roast" | "serious";
  vehicle: { make: string; model: string; year: string };
};

export type FeedbackItem = FeedbackInput & { submittedAt: string; appVersion: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function vehicleField(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, VEHICLE_FIELD_MAX) : "";
}

export function parseFeedbackInput(body: unknown): FeedbackInput | null {
  if (!isRecord(body)) return null;

  const { rating, mode } = body;
  if (rating !== "up" && rating !== "down") return null;
  if (mode !== "roast" && mode !== "serious") return null;

  let text = "";
  if (body.text !== undefined) {
    if (typeof body.text !== "string") return null;
    text = body.text.trim();
    if (text.length > FEEDBACK_MAX_TEXT) return null;
  }

  const vehicle = isRecord(body.vehicle) ? body.vehicle : {};

  return {
    rating,
    text,
    mode,
    vehicle: {
      make: vehicleField(vehicle.make),
      model: vehicleField(vehicle.model),
      year: vehicleField(vehicle.year),
    },
  };
}
