import { RequestHandler } from 'express';
import { presentUser } from '../presenters';
import { AuthService } from '../services/authService';

export function authController(auth: AuthService) {
  const register: RequestHandler = async (req, res) => {
    const { token, user } = await auth.register(req.body);
    res.status(201).json({ token, user: presentUser(user) });
  };

  const login: RequestHandler = async (req, res) => {
    const { token, user } = await auth.login(req.body);
    res.json({ token, user: presentUser(user) });
  };

  return { register, login };
}
