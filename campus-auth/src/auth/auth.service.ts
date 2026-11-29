import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomUUID } from 'node:crypto';
import { User, UsersService } from '../users/users.service';
import { LoginDto, RegisterDto } from './dto';
import { hashPassword, verifyPassword } from './password';

export interface TokenPayload {
  sub: string; // user id
  sid: string; // session id
}

const ACCESS_TTL = 15 * 60; // seconds
const REFRESH_TTL = 7 * 24 * 60 * 60;

// A refresh token is long and random, so a fast hash is enough (unlike a password).
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

@Injectable()
export class AuthService {
  // Checked when the email is unknown, so both login failures do similar work.
  private readonly dummyHash = hashPassword(randomUUID());

  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const passwordHash = await hashPassword(dto.password);
    const user = this.users.create({ name: dto.name, email: dto.email, passwordHash });
    return this.toProfile(user);
  }

  async login(dto: LoginDto) {
    const user = this.users.findByEmail(dto.email);
    const valid = await verifyPassword(dto.password, user?.passwordHash ?? (await this.dummyHash));
    if (!user || !valid) throw new UnauthorizedException('Invalid email or password');

    // One session per user: logging in again replaces the previous one.
    const sid = randomUUID();
    const tokens = await this.signTokens({ sub: user.id, sid });
    user.session = { id: sid, refreshHash: sha256(tokens.refreshToken) };
    return tokens;
  }

  async refresh(refreshToken: string) {
    let payload: TokenPayload;
    try {
      payload = await this.jwt.verifyAsync<TokenPayload>(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET,
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const tokens = await this.signTokens({ sub: payload.sub, sid: payload.sid });

    // With a real database, make this compare-and-replace one atomic update.
    const user = this.users.findById(payload.sub);
    if (!user?.session || user.session.id !== payload.sid) {
      throw new UnauthorizedException('Session has ended');
    }
    if (user.session.refreshHash !== sha256(refreshToken)) {
      user.session = null; // an old token was reused: end the whole session
      throw new UnauthorizedException('Refresh token reuse detected; log in again');
    }
    user.session.refreshHash = sha256(tokens.refreshToken);
    return tokens;
  }

  logout({ sub, sid }: TokenPayload) {
    const user = this.users.findById(sub);
    if (user?.session?.id === sid) user.session = null;
  }

  profile(userId: string) {
    const user = this.users.findById(userId);
    if (!user) throw new UnauthorizedException();
    return this.toProfile(user);
  }

  // Never return passwordHash or session data to the client.
  private toProfile({ id, name, email }: User) {
    return { id, name, email };
  }

  private async signTokens(payload: TokenPayload) {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(
        { ...payload },
        { secret: process.env.JWT_ACCESS_SECRET, expiresIn: ACCESS_TTL, algorithm: 'HS256' },
      ),
      // jwtid makes every refresh token unique, even within the same second.
      this.jwt.signAsync(
        { ...payload },
        { secret: process.env.JWT_REFRESH_SECRET, expiresIn: REFRESH_TTL, algorithm: 'HS256', jwtid: randomUUID() },
      ),
    ]);
    return { accessToken, refreshToken };
  }
}
