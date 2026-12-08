import express from 'express';
import { getGoogleConnectUrl, googleCallback } from '../controllers/googleController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.get('/connect-url', auth, getGoogleConnectUrl);
router.get('/callback', googleCallback);

export default router;
