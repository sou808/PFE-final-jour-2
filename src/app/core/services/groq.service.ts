import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { TokenService } from './token.service';

export interface AiRecommendationRequest {
  sectorName: string; sectorDescription: string; equipmentName: string;
  quantity: number; scope1: number; scope2: number; scope3: number;
  total: number; zone: string;
}
export interface AiAction {
  priority: string; scope: string; title: string; description: string;
  estimatedGain: string; source: string; timeframe: string;
}
export interface AiRecommendationResponse {
  summary: string; urgency: string; benchmark: string;
  scopeDominant: string; generatedAt: string;
  recommendations: AiAction[];
}

@Injectable({ providedIn: 'root' })
export class GroqService {
  private readonly aiBase   = 'http://localhost:9091/api/ai';
  private readonly calcBase = 'http://localhost:9091/api/calculations';

  constructor(private http: HttpClient, private tokenService: TokenService) {}

  private headers(): HttpHeaders {
    const token = this.tokenService.get() ?? '';
    return new HttpHeaders({
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    });
  }

  /**
   * Génère les recommandations IA sans sauvegarde.
   * Utilisé pour le calcul en cours (étape 4).
   */
  getRecommendations(req: AiRecommendationRequest): Observable<AiRecommendationResponse> {
    return this.http.post<AiRecommendationResponse>(
      `${this.aiBase}/recommendations`, req, { headers: this.headers() }
    );
  }

  /**
   * Génère les recommandations IA ET les sauvegarde dans calculation_results.
   * Utilise PATCH /api/calculations/{id}/ai (endpoint authentifié qui fonctionne).
   * - Étape 1 : génère via /api/ai/recommendations
   * - Étape 2 : sauvegarde via /api/calculations/{id}/ai
   */
  getAndSaveRecommendations(
    calculationId: number,
    req: AiRecommendationRequest
  ): Observable<AiRecommendationResponse> {
    return this.http
      .post<AiRecommendationResponse>(
        `${this.aiBase}/recommendations`, req, { headers: this.headers() }
      )
      .pipe(
        tap((ai: AiRecommendationResponse) => {
          // Sauvegarde en arrière-plan (fire & forget) — ne bloque pas l'affichage
          const payload = { aiRecommendationsJson: JSON.stringify(ai) };
          this.http
            .patch(`${this.calcBase}/${calculationId}/ai`, payload, {
              headers: this.headers(),
            })
            .subscribe({
              next: () => console.log(`[GroqService] ✓ IA sauvegardée pour calcul #${calculationId}`),
              error: (e: unknown) => console.warn(`[GroqService] ⚠ Sauvegarde IA échouée :`, e),
            });
        })
      );
  }

  /**
   * Récupère les recommandations sauvegardées depuis le champ
   * aiRecommendationsJson de CalculationResponseDTO.
   * (Pas d'appel HTTP séparé — le JSON est déjà dans l'objet historique)
   */
  parseSavedRecommendations(aiJson: string): AiRecommendationResponse | null {
    if (!aiJson) return null;
    try {
      return JSON.parse(aiJson) as AiRecommendationResponse;
    } catch {
      return null;
    }
  }
}
