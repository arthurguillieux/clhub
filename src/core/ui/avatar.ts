/**
 * Each member's colour when they have no photo: picked from the club's neons by their name, so the
 * same person wears the same colour everywhere (the header, the members, the feed, the recos).
 */
const AVATAR_COLORS = ["#ffcc29", "#29e0ff", "#c04dff", "#ff7a29", "#baff29", "#ff3ec9", "#39ffb0"];

export function avatarColor(name: string): string {
  return AVATAR_COLORS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR_COLORS.length]!;
}

/** The letter shown in the circle. */
export const avatarInitial = (name: string) => (name.trim().charAt(0) || "?").toUpperCase();
