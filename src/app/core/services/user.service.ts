// user.service.ts - Mettre à jour les méthodes
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface User {
  id:           number;
  name:         string;
  emailContact: string;
  role:         string;
  address?:     string;
  phone?:       string;
  companyName?: string;
}

@Injectable({ providedIn: 'root' })
export class UserService {

  private readonly BASE = 'http://localhost:9091/api/users';

  constructor(private http: HttpClient) {}

  getMe(): Observable<User> {
    return this.http.get<User>(`${this.BASE}/me`);
  }

  getAll(): Observable<User[]> {
    return this.http.get<User[]>(this.BASE);
  }

  getById(id: number): Observable<User> {
    return this.http.get<User>(`${this.BASE}/${id}`);
  }

  create(payload: {
    name: string; email: string; password: string;
    companyName?: string; address?: string; phone?: string;
  }): Observable<any> {
    return this.http.post(this.BASE, payload);
  }

  update(id: number, data: any): Observable<User> {
    return this.http.put<User>(`${this.BASE}/${id}`, data);
  }

  changeRole(id: number, role: string): Observable<User> {
    return this.http.patch<User>(`${this.BASE}/${id}/role`, { role });
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.BASE}/${id}`, { responseType: 'text' });
  }

  // ==================== METHODES POUR CHANGEMENT DE MOT DE PASSE ====================

  /**
   * Étape 1: Vérifier le mot de passe actuel et envoyer un email de vérification
   */
  requestPasswordChange(currentPassword: string): Observable<any> {
    return this.http.post(`${this.BASE}/request-password-change`, { currentPassword });
  }

  /**
   * Étape 2: Confirmer le changement de mot de passe avec le token reçu par email
   */
  confirmPasswordChange(token: string, newPassword: string): Observable<any> {
    return this.http.post(`${this.BASE}/confirm-password-change`, { token, newPassword });
  }
}