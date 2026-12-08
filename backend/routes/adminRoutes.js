import express from 'express';
import {
  adminLogin,
  getAdminDashboard,
  updateWithdrawalStatus,
} from '../controllers/adminController.js';
import { adminAuth } from '../middleware/auth.js';

const router = express.Router();

router.post('/login', adminLogin);
router.get('/dashboard', adminAuth, getAdminDashboard);
router.patch('/withdrawals/:id', adminAuth, updateWithdrawalStatus);

export default router;
