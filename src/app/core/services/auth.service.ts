import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly API = 'http://localhost:9091';

  constructor(
    private router: Router,
    private http: HttpClient
  ) {}

  // ── Auth classique ────────────────────────────────────────────────────

  login(email: string, password: string): Observable<any> {
    return this.http.post(`${this.API}/api/auth/login`, { email, password });
  }

  register(data: any): Observable<any> {
    return this.http.post(`${this.API}/api/auth/register`, data);
  }

  verifyEmail(token: string): Observable<any> {
    return this.http.post(`${this.API}/api/auth/verify-email`, { token });
  }

  resendVerificationEmail(email: string): Observable<any> {
    return this.http.post(`${this.API}/api/auth/resend-verification`, { email });
  }

  // ── Session ───────────────────────────────────────────────────────────

  saveSession(token: string, user: any): void {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this.router.navigate(['/login']);
  }

  getCurrentUser(): any {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  isAuthenticated(): boolean {
    return !!localStorage.getItem('token');
  }

  isAdmin(): boolean {
    const user = this.getCurrentUser();
    return user?.role === 'ADMIN';
  }

  // ── Google OAuth2 ─────────────────────────────────────────────────────

  /**
   * Redirige le navigateur vers Google via Spring Security OAuth2
   */
  loginWithGoogle(): void {
    window.location.href = `${this.API}/oauth2/authorization/google`;
  }

  /**
   * Lit les paramètres de l'URL de redirection OAuth2 et retourne
   * { token, user } si tout est valide, null sinon.
   * Appelé par OAuthRedirectComponent — ne navigue pas lui-même.
   */
  parseOAuth2Params(): { token: string; user: any } | null {
    const p = new URLSearchParams(window.location.search);
    const token  = p.get('token');
    const email  = p.get('email');
    const name   = p.get('name');
    const userId = p.get('userId');
    const role   = p.get('role');

    if (!token || !email) return null;

    const user = {
      id:    userId ? parseInt(userId, 10) : null,
      email,
      name:  name ?? email,
      role:  role ?? 'USER'
    };

    return { token, user };
  }

  /**
   * Lit les paramètres d'erreur OAuth2 envoyés par le backend
   * (ex : email personnel bloqué).
   */
  parseOAuth2Error(): { error: string; message: string } | null {
    const p = new URLSearchParams(window.location.search);
    const error   = p.get('error');
    const message = p.get('message');
    if (!error) return null;
    return {
      error,
      message: message ? decodeURIComponent(message) : 'Connexion refusée.'
    };
  }

  // ── (non utilisé dans votre flow actuel, conservé si besoin) ─────────
  exchangeOAuth2Code(code: string): Observable<any> {
    return this.http.post(`${this.API}/api/auth/oauth2/exchange`, { code });
  }
}