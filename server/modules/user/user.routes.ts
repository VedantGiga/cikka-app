import { Router } from 'express';
import {
  getProfileHandler,
  updateProfileHandler,
  getWalletHandler,
  getNotificationsHandler,
} from './user.controller';
import { authenticateJWT } from '../../middleware/auth.middleware';

const router = Router();

// All user routes protected by JWT
router.use(authenticateJWT);

router.get('/profile', getProfileHandler);
router.put('/profile', updateProfileHandler);
router.get('/wallet', getWalletHandler);
router.get('/notifications', getNotificationsHandler);

export default router;
