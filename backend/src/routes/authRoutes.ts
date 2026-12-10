import { Router } from 'express';
import { authController } from '../controllers/authController';
import { validate } from '../middleware/validate';
import { AuthService } from '../services/authService';
import { loginSchema, registerSchema } from '../validation/schemas';

export function authRoutes(auth: AuthService): Router {
  const controller = authController(auth);
  return Router()
    .post('/register', validate(registerSchema), controller.register)
    .post('/login', validate(loginSchema), controller.login);
}
