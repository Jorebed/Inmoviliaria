import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { tap } from 'rxjs';
import { AuthSession } from '../models/full-stack.models';

export const API_URL = 'http://localhost:3000/api';
const TOKEN_KEY = 'inmo-gestion-360-token';
const USER_KEY = 'inmo-gestion-360-user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  get session(): AuthSession['user'] | null {
    const stored = localStorage.getItem(USER_KEY);
    if (!stored) return null;
    try {
      return JSON.parse(stored) as AuthSession['user'];
    } catch (error) {
      localStorage.removeItem(USER_KEY);
      throw new Error('La sesión guardada está dañada. Inicia sesión nuevamente.', { cause: error });
    }
  }

  login(email: string, password: string) {
    return this.http.post<AuthSession>(`${API_URL}/auth/login`, { email, password }).pipe(
      tap((session) => {
        localStorage.setItem(TOKEN_KEY, session.accessToken);
        localStorage.setItem(USER_KEY, JSON.stringify(session.user));
      }),
    );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}
