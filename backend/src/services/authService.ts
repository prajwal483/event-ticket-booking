import { PasswordHasher } from '../auth/passwordHasher';
import { TokenService } from '../auth/tokenService';
import { ConflictError, UnauthorizedError } from '../domain/errors';
import { UserRecord } from '../domain/types';
import { UserRepository } from '../repositories/types';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  token: string;
  user: UserRecord;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  /** Creates a regular user. Admin accounts only come from the seed script. */
  async register(input: RegisterInput): Promise<AuthResult> {
    const email = normaliseEmail(input.email);
    if (await this.users.findByEmail(email)) {
      throw new ConflictError('An account with this email already exists');
    }
    const user = await this.users.create({
      name: input.name.trim(),
      email,
      passwordHash: await this.hasher.hash(input.password),
      role: 'USER',
    });
    return this.issueToken(user);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.users.findByEmail(normaliseEmail(input.email));
    // Same message either way, so the API never reveals which emails are registered.
    if (!user || !(await this.hasher.verify(input.password, user.passwordHash))) {
      throw new UnauthorizedError('Invalid email or password');
    }
    return this.issueToken(user);
  }

  private issueToken(user: UserRecord): AuthResult {
    return { token: this.tokens.sign({ sub: user.id, role: user.role }), user };
  }
}

function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}
