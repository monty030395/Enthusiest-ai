// Checks an Authorization header against a shared secret. Refuses outright
// when the secret is unset or empty, so a missing env var can never leave
// an endpoint open. No imports, so `node --test` can load it directly.

export function bearerMatches(header: string | null, secret: string | undefined): boolean {
  if (typeof secret !== "string" || secret.length === 0) return false;
  if (header === null) return false;

  const expected = `Bearer ${secret}`;
  if (header.length !== expected.length) return false;

  // Constant-time compare so response timing doesn't leak the secret
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= header.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}
