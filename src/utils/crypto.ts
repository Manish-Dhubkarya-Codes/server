import crypto from 'crypto';

const BACKEND_KEY = process.env.BACKEND_ENCRYPTION_KEY || 'B@ckend$3cr3tK3y#2024!AES256Bit!!';
const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16;
const SALT = 'student-mgmt-salt-v1';

/**
 * Derive a 32-byte key from the backend secret using scrypt
 */
const getDerivedKey = (): Buffer => {
  return crypto.scryptSync(BACKEND_KEY, SALT, 32);
};

/**
 * Level 2 Encryption (Backend layer)
 * Input:  Level1-encrypted string from frontend
 * Output: Level2(Level1(plaintext)) stored in MongoDB
 */
export const encryptLevel2 = (data: string): string => {
  const key = getDerivedKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(data, 'utf8', 'base64');
  encrypted += cipher.final('base64');
  // Format: ivHex:encryptedBase64
  return `${iv.toString('hex')}:${encrypted}`;
};

/**
 * Level 2 Decryption (Backend removes its own layer)
 * Input:  Level2(Level1(plaintext)) from MongoDB
 * Output: Level1(plaintext) — still encrypted, sent to frontend
 */
export const decryptLevel2 = (data: string): string => {
  const key = getDerivedKey();
  const [ivHex, encrypted] = data.split(':');
  if (!ivHex || !encrypted) {
    throw new Error('Invalid encrypted data format');
  }
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  let decrypted = decipher.update(encrypted, 'base64', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
};

/**
 * SHA-256 hash for indexed/searchable fields (email, password)
 * Used for login validation without exposing plaintext
 */
export const hashData = (data: string): string => {
  return crypto
    .createHash('sha256')
    .update(data.trim().toLowerCase())
    .digest('hex');
};
