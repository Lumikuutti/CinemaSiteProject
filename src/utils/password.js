import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;
const BCRYPT_PREFIX = /^\$2[aby]\$/;

export function hashPassword(plain) {
  return bcrypt.hash(String(plain), SALT_ROUNDS);
}

export function isHashed(stored) {
  return BCRYPT_PREFIX.test(String(stored ?? ''));
}

export async function verifyPassword(plain, stored) {
  if (!stored) return false;
  if (isHashed(stored)) return bcrypt.compare(String(plain), stored);
  return String(plain) === stored;
}
