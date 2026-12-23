/** Tarix sahələri "25.12.2026" kimi yazılır, serverə "2026-12-25" gedir. */
export function toIsoDate(text: string): string | null {
  const match = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(text.trim());
  if (!match) return null;
  const [day, month, year] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

export function fromIsoDate(iso: string | null | undefined): string {
  return iso ? iso.slice(0, 10).split('-').reverse().join('.') : '';
}
