import { Router } from 'express';
import {
  register, validateEmail, login, updateProfile,
  upsertCompany, updateLogo, getMe, deleteUser,
} from '../controllers/user.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rate-limit.js';
import {
  registerSchema, loginSchema, validationCodeSchema,
  updateProfileSchema, companySchema,
} from '../validators/user.validator.js';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), register);
router.put('/validation', validate(validationCodeSchema), validateEmail);
router.post('/login', authLimiter, validate(loginSchema), login);

// Protected
router.use(protect);
router.put('/register', validate(updateProfileSchema), updateProfile);
router.patch('/company', validate(companySchema), upsertCompany);
router.patch('/logo', updateLogo);
router.get('/', getMe);
router.delete('/', deleteUser);

export default router;
