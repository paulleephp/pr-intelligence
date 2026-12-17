export const AUTH_PATTERNS = [
  'if (!user.hasPermission',
  'if (user.isAdmin',
  'hasPermission',
  'permission validation',
]

export const PASSWORD_HASHING_PATTERNS = [
  'bcrypt',
  'bcryptjs',
  'argon2',
  'scrypt',
  'pbkdf2',
  'pbkdf2Sync(',
  'scryptSync(',
]

export const CRYPTO_ALGO_PATTERNS = ['md5', 'sha1', 'des', '3des', 'ecb']
