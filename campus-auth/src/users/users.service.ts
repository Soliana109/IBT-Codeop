import { ConflictException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

export interface Session {
  id: string; // stays the same while tokens rotate
  refreshHash: string; // hash of the only refresh token currently accepted
}

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  session: Session | null;
}

/** In-memory store for the demo: data is lost on restart. Replace with your database. */
@Injectable()
export class UsersService {
  private readonly users = new Map<string, User>();

  findById(id: string): User | undefined {
    return this.users.get(id);
  }

  findByEmail(email: string): User | undefined {
    return [...this.users.values()].find((u) => u.email === email);
  }

  // The duplicate check and insert run together, with no await between them.
  create(data: Pick<User, 'name' | 'email' | 'passwordHash'>): User {
    if (this.findByEmail(data.email)) throw new ConflictException('Email already registered');
    const user: User = { ...data, id: randomUUID(), session: null };
    this.users.set(user.id, user);
    return user;
  }
}
