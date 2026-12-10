import { RequestHandler, Response } from 'express';
import { TokenService } from '../auth/tokenService';
import { UnauthorizedError } from '../domain/errors';
import { Role } from '../domain/types';
import { UserRepository } from '../repositories/types';

export interface CurrentUser {
  id: string;
  role: Role;
}

/**
 * Requires a valid `Authorization: Bearer <token>` header and puts the caller
 * on `res.locals.user`. The role is read from the database rather than the
 * token, so a deleted or demoted user loses access immediately.
 */
/** The logged-in caller, as set by `authenticate`. */
export function currentUser(res: Response): CurrentUser {
  return res.locals.user as CurrentUser;
}

export function authenticate(tokens: TokenService, users: UserRepository): RequestHandler {
  return async (req, res, next) => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedError('Authentication required');
    }
    const { sub } = tokens.verify(token);
    const user = await users.findById(sub);
    if (!user) {
      throw new UnauthorizedError('Invalid or expired token');
    }
    res.locals.user = { id: user.id, role: user.role } satisfies CurrentUser;
    next();
  };
}
