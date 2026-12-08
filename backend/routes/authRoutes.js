import express from 'express';
import {
  getMe,
  login,
  register,
  requestRegistrationOtp,
  updateProfile,
  verifyRegistrationOtp,
} from '../controllers/authController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.post('/request-otp', requestRegistrationOtp);
router.post('/verify-otp', verifyRegistrationOtp);
router.post('/register', register);
router.post('/login', login);
router.get('/me', auth, getMe);
router.patch('/profile', auth, updateProfile);
router.put('/profile', auth, updateProfile);

export default router;
