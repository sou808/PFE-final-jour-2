import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, of } from 'rxjs';

export interface ChatMessage {
  role:      'user' | 'assistant';
  content:   string;
  timestamp: Date;
}

export interface ChatResponse {
  reply: string;
}

@Injectable({ providedIn: 'root' })
export class ChatService {

  private readonly base = 'http://localhost:9091/api/chat';

  constructor(private http: HttpClient) {}

  sendMessage(message: string, history: ChatMessage[]): Observable<ChatResponse> {
    const formattedHistory = history.slice(-10).map(m => ({
      role: m.role, content: m.content
    }));
    return this.http.post<ChatResponse>(
      `${this.base}/message`,
      { message, history: formattedHistory }
    ).pipe(
      catchError((err) => {
        let msg = '⚠️ Service indisponible. Réessayez dans un instant.';
        if (err.status === 429) msg = '⏳ Trop de requêtes. Attendez quelques secondes.';
        else if (err.status === 500) msg = '⚠️ Erreur serveur. Vérifiez les logs Spring Boot.';
        else if (err.status === 401) msg = '🔑 Session expirée. Reconnectez-vous.';
        return of({ reply: msg });
      })
    );
  }

  getHistory(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/history`);
  }

  deleteHistory(): Observable<void> {
    return this.http.delete<void>(`${this.base}/history`);
  }
}
