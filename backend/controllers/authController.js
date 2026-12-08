import bcrypt from 'bcryptjs';
import Availability from '../models/Availability.js';
import User from '../models/User.js';
import { signUserToken } from '../middleware/auth.js';
import { getEmailConfigStatus } from '../utils/bookingNotifications.js';
import { createAndSendEmailOtp, verifyEmailOtp } from '../utils/otp.js';
import { slugify } from '../utils/slugify.js';

const toUserResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  slug: user.slug,
  businessName: user.businessName,
  businessDescription: user.businessDescription,
  brandTheme: user.brandTheme,
  brandAccent: user.brandAccent,
  timezone: user.timezone,
  googleCalendarConnected: user.googleCalendarConnected,
  googleCalendarId: user.googleCalendarId,
  payoutDetails: user.payoutDetails,
  stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
  emailConfigured: getEmailConfigStatus().configured,
});

const createUniqueSlug = async (rawName, excludeUserId = null) => {
  const baseSlug = slugify(rawName) || 'business';
  let finalSlug = baseSlug;
  let counter = 1;

  while (
    await User.findOne(
      excludeUserId
        ? { slug: finalSlug, _id: { $ne: excludeUserId } }
        : { slug: finalSlug }
    )
  ) {
    finalSlug = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return finalSlug;
};

export const requestRegistrationOtp = async (req, res) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Valid email is required' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const result = await createAndSendEmailOtp({ email, purpose: 'registration' });

    res.json({
      message:
        result.delivery === 'dev'
          ? `Verification code generated (dev mode): ${result.devOtp}`
          : 'Verification code sent to your email',
      ...(result.devOtp ? { devOtp: result.devOtp } : {}),
    });
  } catch (error) {
    res.status(500).json({ message: 'Could not send verification code', error: error.message });
  }
};

export const verifyRegistrationOtp = async (req, res) => {
  try {
    const { email, emailOtp } = req.body;
    const result = await verifyEmailOtp({
      email,
      purpose: 'registration',
      code: emailOtp,
      consume: false,
    });

    if (!result.verified) {
      return res.status(400).json({ message: result.reason || 'Invalid OTP' });
    }

    res.json({ message: 'Email verified' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const register = async (req, res) => {
  try {
    const { name, businessName, email, password, emailOtp } = req.body;
    const normalizedEmail = String(email || '').toLowerCase().trim();

    if (!name || !businessName || !normalizedEmail || !password) {
      return res.status(400).json({ message: 'Name, business name, email, and password are required' });
    }

    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const otpResult = await verifyEmailOtp({
      email: normalizedEmail,
      purpose: 'registration',
      code: emailOtp,
      consume: true,
    });

    if (!otpResult.verified) {
      return res.status(400).json({ message: otpResult.reason || 'Email verification is required' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const slug = await createUniqueSlug(businessName || name);

    const user = await User.create({
      name: String(name).trim(),
      businessName: String(businessName).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      slug,
    });

    // Seed default weekday availability (Mon-Fri 09:00-17:00) so booking pages work immediately
    const defaultDays = [1, 2, 3, 4, 5].map((dayOfWeek) => ({
      userId: user._id,
      dayOfWeek,
      slots: [{ startTime: '09:00', endTime: '17:00' }],
    }));
    await Availability.insertMany(defaultDays);

    const token = signUserToken(user);
    res.status(201).json({
      message: 'Account created successfully',
      token,
      user: toUserResponse(user),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const normalizedEmail = String(req.body.email || '').toLowerCase().trim();
    const { password } = req.body;

    if (!normalizedEmail || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const matches = await bcrypt.compare(password, user.password);
    if (!matches) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signUserToken(user);
    res.json({
      message: 'Logged in successfully',
      token,
      user: toUserResponse(user),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user: toUserResponse(user) });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { businessName, businessDescription, timezone, brandTheme, brandAccent } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (businessName !== undefined) user.businessName = businessName;
    if (businessDescription !== undefined) user.businessDescription = businessDescription;
    if (timezone !== undefined) user.timezone = timezone;
    if (brandTheme !== undefined) user.brandTheme = brandTheme;
    if (brandAccent !== undefined) user.brandAccent = brandAccent;

    user.slug = await createUniqueSlug(user.businessName || user.name, user._id);

    await user.save();

    res.json({
      message: 'Profile updated successfully',
      user: toUserResponse(user),
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
