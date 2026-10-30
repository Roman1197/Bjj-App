/** The parts of a name Apple hands back; any of them can be missing. */
export interface NameParts {
  givenName?: string | null;
  middleName?: string | null;
  familyName?: string | null;
  nickname?: string | null;
}

/**
 * A display name the API will accept (2–60 characters), or undefined to let it pick one.
 *
 * Apple sends the name only on the very first sign-in to the app and never puts it in the
 * token, so this is the one chance to keep it. Sending anything the API's schema rejects would
 * fail that sign-in — and the retry arrives without a name.
 */
export function displayNameFrom(parts: NameParts | null | undefined): string | undefined {
  if (!parts) return undefined;
  const full = [parts.givenName, parts.middleName, parts.familyName]
    .map((p) => p?.trim())
    .filter(Boolean)
    .join(' ');
  const name = (full || parts.nickname?.trim() || '').replace(/\s+/g, ' ');
  const clamped = name.slice(0, 60).trim();
  return clamped.length >= 2 ? clamped : undefined;
}
