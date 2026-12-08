import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;
// Match standard bcrypt modular crypt format prefixes ($2a$, $2b$, $2y$)
const BCRYPT_PREFIX = /^\$2[aby]\$/;

// Hash a plain-text password using bcrypt with 10 salt rounds
export function hashPassword(plain) {
  return bcrypt.hash(String(plain), SALT_ROUNDS);
}

// Check whether a stored password string is already a bcrypt hash
export function isHashed(stored) {
  return BCRYPT_PREFIX.test(String(stored ?? ''));
}

// Compare a plain-text candidate against a bcrypt hash, falling back to direct comparison for legacy plain-text rows
export async function verifyPassword(plain, stored) {
  if (!stored) return false;
  if (isHashed(stored)) return bcrypt.compare(String(plain), stored);
  return String(plain) === stored;
}