// lib/auth.ts
// Student Password & PIN Generation & Authentication
import bcrypt from "bcryptjs";
import crypto from "crypto";

/**
 * Generates a derived, hashed initial password for a student.
 * Format: UPPERCASE_LAST_NAME + LAST_4_DIGITS_OF_ID + RANDOM_4_CHARS
 */
export async function generateInitialStudentPassword(
  lastName: string,
  studentId: string
): Promise<{ hashed: string; plaintext: string }> {
  // Fully random (no surname or ID fragments). lastName/studentId are kept
  // in the signature so existing callers do not change.
  void lastName;
  void studentId;
  // Unambiguous characters only (no 0/O, 1/l/I) so it is easy to read off a card.
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnpqrstuvwxyz";
  const digits = "23456789";
  const all = upper + lower + digits;
  const pick = (set: string) => set[crypto.randomInt(set.length)];
  const chars = [pick(upper), pick(lower), pick(digits)];
  while (chars.length < 10) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  const plaintext = chars.join("");
  const hashed = await bcrypt.hash(plaintext, 10);
  return { hashed, plaintext };
}

/**
 * Returns the plaintext version of the derived password.
 */
export function getPlaintextStudentPassword(
  lastName: string,
  studentId: string,
  randomPart: string
): string {
  const cleanLastName = lastName.trim().toUpperCase().replace(/[^A-Z]/g, "");
  const lastFourDigits = studentId.trim().slice(-4);
  return `${cleanLastName}${lastFourDigits}${randomPart}`;
}

/**
 * Generates a cryptographically secure 6-digit PIN for a student.
 */
export function generateStudentPin(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

/**
 * Hashes a PIN.
 */
export async function hashPin(pin: string): Promise<string> {
  return bcrypt.hash(pin, 10);
}

/**
 * Verifies a PIN against its hash.
 */
export async function verifyStudentPin(
  plainPin: string,
  hashedPin: string
): Promise<boolean> {
  return bcrypt.compare(plainPin, hashedPin);
}

/**
 * Verifies a student's password during login.
 */
export async function verifyStudentPassword(
  plainPassword: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(plainPassword, hashedPassword);
}

/**
 * Hashes a password.
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, 10);
}

/**
 * Validates password strength.
 */
export function validatePasswordStrength(password: string): {
  valid: boolean;
  message: string;
} {
  if (password.length < 8) {
    return { valid: false, message: "Password must be at least 8 characters" };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: "Password must contain an uppercase letter" };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: "Password must contain a lowercase letter" };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: "Password must contain a number" };
  }
  return { valid: true, message: "Password is strong" };
}