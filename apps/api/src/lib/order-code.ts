const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // tanpa I,O,0,1

export function generateOrderCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let code = "";
  for (const b of bytes) {
    code += ALPHABET[b % ALPHABET.length]!;
  }
  return `ORD-${code}`;
}
