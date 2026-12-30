/** Standard PDF fonts are WinAnsi; drop characters they cannot draw. */
export function winAnsi(value: string): string {
  return value
    .replace(/₹/g, "INR ")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, "");
}

export function inr(paise: number): string {
  return `INR ${(paise / 100).toFixed(2)}`;
}
