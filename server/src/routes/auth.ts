import { Router } from 'express';
import { login, getProfile, updateProfile } from '../controllers/auth.js';
import { auth } from '../middlewares/auth.js';

const router = Router();

router.post('/login', login);
router.get('/profile', auth, getProfile);
router.put('/profile', auth, updateProfile);

export default router;
