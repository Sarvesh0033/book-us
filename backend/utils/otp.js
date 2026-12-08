import crypto from 'node:crypto';
import EmailOtp from '../models/EmailOtp.js';
import { getEmailConfigStatus, sendOtpNotification } from './bookingNotifications.js';

const OTP_TTL_MS = 10 * 60 * 1000;

const hashOtp = (email, purpose, code) => {
  const secret = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'bookme-otp-secret');
  if (!secret) {
    throw new Error('JWT_SECRET must be set in production');
  }
  return crypto
    .createHmac('sha256', secret)
    .update(`${email.toLowerCase().trim()}:${purpose}:${String(code).trim()}`)
    .digest('hex');
};

export const createAndSendEmailOtp = async ({ email, purpose }) => {
  const normalizedEmail = String(email || '').toLowerCase().trim();
  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = hashOtp(normalizedEmail, purpose, code);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  await EmailOtp.deleteMany({ email: normalizedEmail, purpose });
  await EmailOtp.create({
    email: normalizedEmail,
    purpose,
    codeHash,
    expiresAt,
  });

  const emailStatus = getEmailConfigStatus();
  if (emailStatus.configured) {
    await sendOtpNotification({ email: normalizedEmail, code, purpose });
    return { sent: true, delivery: 'email' };
  }

  // Fallback when Brevo is not configured (local dev or demo mode with ALLOW_DEV_OTP=true)
  const exposeDevOtp =
    process.env.NODE_ENV !== 'production' || process.env.ALLOW_DEV_OTP === 'true';
  console.log(`[BookUs Dev OTP] (${purpose}) ${normalizedEmail} -> ${code}`);
  return {
    sent: true,
    delivery: 'dev',
    devOtp: exposeDevOtp ? code : undefined,
  };
};

export const verifyEmailOtp = async ({ email, purpose, code, consume = false }) => {
  const normalizedEmail = String(email || '').toLowerCase().trim();
  const cleanCode = String(code || '').trim();

  if (!normalizedEmail || !cleanCode) {
    return { verified: false, reason: 'Email and verification code are required' };
  }

  const record = await EmailOtp.findOne({ email: normalizedEmail, purpose }).sort({ createdAt: -1 });
  if (!record) {
    return { verified: false, reason: 'No verification code found. Please request a new code.' };
  }

  if (record.expiresAt < new Date()) {
    await EmailOtp.deleteMany({ email: normalizedEmail, purpose });
    return { verified: false, reason: 'Verification code expired. Please request a new code.' };
  }

  const expectedHash = hashOtp(normalizedEmail, purpose, cleanCode);
  if (record.codeHash !== expectedHash) {
    return { verified: false, reason: 'Invalid verification code' };
  }

  if (consume) {
    await EmailOtp.deleteMany({ email: normalizedEmail, purpose });
  }

  return { verified: true };
};
