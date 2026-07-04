import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AuthResponse {
  token: string;
  tokenType: string;
  userId: number;
  name: string;
  email: string;
  roles: string[];
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenKey = 'cyber_token';
  private readonly userKey = 'cyber_user';

  constructor(private http: HttpClient, private router: Router) {}

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/login`, { email, password })
      .pipe(tap(res => this.saveSession(res)));
  }

  register(data: RegisterPayload): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/register`, data)
      .pipe(tap(res => this.saveSession(res)));
  }

  private saveSession(res: AuthResponse): void {
    localStorage.setItem(this.tokenKey, res.token);
    localStorage.setItem(this.userKey, JSON.stringify(res));
  }

  token(): string | null { return localStorage.getItem(this.tokenKey); }

  user(): AuthResponse | null {
    const raw = localStorage.getItem(this.userKey);
    return raw ? JSON.parse(raw) as AuthResponse : null;
  }

  isLoggedIn(): boolean { return !!this.token(); }
  hasRole(role: string): boolean { return this.user()?.roles?.includes(role) ?? false; }

  isDirector(): boolean {
    const user = this.user();
    if (!user) return false;
    const roles = user.roles || [];
    const email = (user.email || '').toLowerCase();
    return roles.includes('DIRECTOR') || email.includes('director') || (roles.includes('VIEWER') && !roles.includes('ADMIN') && !roles.includes('ANALYST'));
  }

  roleLabel(): string {
    if (this.isDirector()) return 'Director del Colegio';
    if (this.hasRole('ANALYST')) return 'Analista de Seguridad';
    if (this.hasRole('ADMIN')) return 'Administrador TI';
    return 'Usuario';
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    this.router.navigateByUrl('/login');
  }
}
