const fmt = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });

/** « 28 novembre 2026 », from a calendar day (YYYY-MM-DD). */
export const shortDate = (day: string) => fmt.format(new Date(`${day}T00:00:00Z`));
