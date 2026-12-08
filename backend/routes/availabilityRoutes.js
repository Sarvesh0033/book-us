import express from 'express';
import { getAvailability, saveAvailability } from '../controllers/availabilityController.js';
import auth from '../middleware/auth.js';

const router = express.Router();

router.get('/', auth, getAvailability);
router.put('/', auth, saveAvailability);
router.post('/', auth, saveAvailability);

export default router;
