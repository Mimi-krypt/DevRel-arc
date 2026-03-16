/**
 * Detects Solana addresses in a given text.
 *
 * Solana addresses are base58-encoded, 32-44 characters long,
 * using the alphabet: 123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz
 * (no 0, O, I, l)
 */

const SOLANA_ADDRESS_REGEX = /\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g;

// Common false positives to filter out
const FALSE_POSITIVE_PATTERNS = [
  /^[a-zA-Z]+$/, // pure alphabetical strings
  /^[0-9]+$/, // pure numbers
  /^https?/i, // URLs
  /^www\./i,
];

// Known Solana program IDs and common prefixes to boost confidence
const KNOWN_PREFIXES = [
  "So1", // SOL token
  "Token",
  "pump", // pump.fun tokens
];

export function detectSolanaAddresses(text: string): string[] {
  if (!text) return [];

  const matches = text.match(SOLANA_ADDRESS_REGEX);
  if (!matches) return [];

  return [...new Set(matches)].filter((candidate) => {
    // Filter out false positives
    if (FALSE_POSITIVE_PATTERNS.some((p) => p.test(candidate))) {
      return false;
    }

    // Must be at least 32 chars (real Solana addresses are 32-44)
    if (candidate.length < 32) {
      return false;
    }

    // Check for reasonable mix of character types (addresses aren't all one case)
    const hasUpper = /[A-Z]/.test(candidate);
    const hasLower = /[a-z]/.test(candidate);
    const hasDigit = /[0-9]/.test(candidate);
    const charTypesPresent = [hasUpper, hasLower, hasDigit].filter(Boolean).length;

    return charTypesPresent >= 2;
  });
}

export function textContainsSolanaAddress(text: string): boolean {
  return detectSolanaAddresses(text).length > 0;
}
