export function roleKey(name: string): string {
  return `users.roles.${name}`;
}

export function userInitial(name: string): string {
  // First letter of the first substantial word (skips titles like "د." / "م.").
  const words = name
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[.．]/g, ''));
  const word = words.find((w) => w.length > 1) ?? words[0] ?? '';
  return (word.charAt(0) || '?').toUpperCase();
}
