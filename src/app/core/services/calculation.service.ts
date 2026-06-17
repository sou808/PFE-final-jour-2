import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

// ── Interfaces ────────────────────────────────────────────────────
export interface CalculationResult {
  id:                    number;
  sectorName:            string;
  equipmentName:         string;
  quantity:              number;
  scope1:                number;
  scope2:                number;
  scope3:                number;
  total:                 number;
  calculatedAt:          string;
  inputsJson?:           string;
  aiRecommendationsJson?: string;
}

export interface CalculationRequest {
  sectorId:       number;
  equipmentId:    number;
  quantity:       number;
  selectedScopes: number[];
  inputs:         Record<string, number>;
}

export interface PageResult {
  content:       CalculationResult[];
  totalElements: number;
  totalPages:    number;
  page:          number;
}

export interface AnalyticsResult {
  totalCalculations: number;
  totalCO2:          number;
  averageCO2:        number;
}

// ── Service ───────────────────────────────────────────────────────
@Injectable({ providedIn: 'root' })
export class CalculationService {

  private readonly BASE = 'http://localhost:9091/api/calculations';

  constructor(private http: HttpClient) {}

  // POST /api/calculations
  calculate(req: CalculationRequest): Observable<CalculationResult> {
    // Envoyer TOUTES les variables telles quelles — le backend résout les formules
    const sanitized = this.sanitize(req.inputs);
    const payload   = { ...req, inputs: sanitized };
    console.log('=== REQUÊTE CALCUL ===', payload);
    return this.http.post<CalculationResult>(this.BASE, payload);
  }

  /**
   * Nettoie les valeurs null / NaN / Infinity uniquement.
   * PAS de renommage, PAS de filtrage par clé — le backend gère tout.
   */
  private sanitize(inputs: Record<string, number>): Record<string, number> {
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(inputs)) {
      out[k] = (v === null || v === undefined || isNaN(Number(v)) || !isFinite(Number(v))) ? 0 : Number(v);
    }
    return out;
  }

  // GET /api/calculations/history
  getHistory(page = 0, size = 20): Observable<PageResult> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResult>(`${this.BASE}/history`, { params });
  }

  // GET /api/calculations
  getAll(page = 0, size = 20): Observable<PageResult> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResult>(this.BASE, { params });
  }

  // DELETE /api/calculations/{id}
  deleteById(id: number): Observable<void> {
    return this.http.delete<void>(`${this.BASE}/${id}`);
  }

  // DELETE /api/calculations/history
  clearHistory(): Observable<void> {
    return this.http.delete<void>(`${this.BASE}/history`);
  }

  // GET /api/calculations/analytics
  getAnalytics(): Observable<AnalyticsResult> {
    return this.http.get<AnalyticsResult>(`${this.BASE}/analytics`);
  }
}