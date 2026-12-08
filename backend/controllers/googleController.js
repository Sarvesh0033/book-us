import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getOAuthClient } from '../utils/googleCalendar.js';

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  return 'bookme-dev-secret-change-in-prod';
};

export const getGoogleConnectUrl = async (req, res) => {
  try {
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return res.status(503).json({
        message: 'Google Calendar OAuth is not configured in backend .env (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)',
      });
    }

    const oauth2Client = getOAuthClient();
    const state = jwt.sign({ userId: req.user.id }, getJwtSecret(), { expiresIn: '15m' });

    const url = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: ['https://www.googleapis.com/auth/calendar.events'],
      state,
    });

    res.json({ url });
  } catch (error) {
    res.status(500).json({ message: 'Could not generate Google OAuth URL', error: error.message });
  }
};

export const googleCallback = async (req, res) => {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  try {
    const { code, state } = req.query;
    if (!code || !state) {
      return res.redirect(`${clientUrl}/profile?calendar=error`);
    }

    const decoded = jwt.verify(String(state), getJwtSecret());
    const oauth2Client = getOAuthClient();
    const { tokens } = await oauth2Client.getToken(String(code));

    const update = { googleCalendarConnected: true };
    if (tokens.refresh_token) {
      update.googleRefreshToken = tokens.refresh_token;
    }

    await User.findByIdAndUpdate(decoded.userId, update);
    res.redirect(`${clientUrl}/profile?calendar=connected`);
  } catch (error) {
    console.error('Google OAuth callback error:', error.message);
    res.redirect(`${clientUrl}/profile?calendar=error`);
  }
};
