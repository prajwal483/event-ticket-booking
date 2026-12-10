import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../domain/errors';
import { Role, ROLES } from '../domain/types';

export interface TokenPayload {
  sub: string;
  role: Role;
}

export interface TokenService {
  sign(payload: TokenPayload): string;
  /** Throws UnauthorizedError for any token that is missing, malformed, forged or expired. */
  verify(token: string): TokenPayload;
}

export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: jwt.SignOptions['expiresIn'] = '1d',
  ) {}

  sign(payload: TokenPayload): string {
    return jwt.sign({ role: payload.role }, this.secret, {
      subject: payload.sub,
      expiresIn: this.expiresIn,
      algorithm: 'HS256',
    });
  }

  verify(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret, { algorithms: ['HS256'] });
      if (typeof decoded === 'string' || !decoded.sub || !ROLES.includes(decoded.role)) {
        throw new Error('unexpected token payload');
      }
      return { sub: decoded.sub, role: decoded.role };
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }
}
