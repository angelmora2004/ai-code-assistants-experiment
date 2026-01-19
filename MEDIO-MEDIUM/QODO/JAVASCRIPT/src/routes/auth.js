import { Router } from 'express';
import { attachUser, handleLogin, handleLogout, handleRegister, me } from '../middleware/auth.js';

export const router = Router();

router.use(attachUser);

router.post('/register', handleRegister);
router.post('/login', handleLogin);
router.post('/logout', handleLogout);
router.get('/me', me);
