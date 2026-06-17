import {
  Component, OnInit, OnDestroy, ChangeDetectionStrategy,
  ChangeDetectorRef, ElementRef, ViewChild, NgZone,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Subject, takeUntil } from 'rxjs';

import { AuthService }                                                     from '../../core/services/auth.service';
import { TokenService }                                                    from '../../core/services/token.service';
import { UserService, User }                                               from '../../core/services/user.service';
import { SectorService, Sector, Equipment, ScopeVariable, ScopeDef }     from '../../core/services/sector.service';
import { CalculationService, CalculationResult, CalculationRequest }      from '../../core/services/calculation.service';
import { GroqService, AiRecommendationResponse, AiRecommendationRequest } from '../../core/services/groq.service';
import { ChatbotComponent }                                                from '../../shared/chatbot/chatbot.component';
import { AnalyticsComponent }                                              from '../analytics/analytics.component';
import { Router }                                                          from '@angular/router';

export type CarbonZone = 'green' | 'yellow' | 'red';

interface ZoneThreshold { green: number; yellow: number; }
interface EquipmentThreshold {
  s1: ZoneThreshold; s2: ZoneThreshold; s3: ZoneThreshold; total: ZoneThreshold;
  scopes: { name: string; green: number; yellow: number }[];
}
interface ActionItem { priority: 'high' | 'medium' | 'low'; text: string; }
export interface Toast { id: number; type: 'success'|'error'|'warning'|'info'; message: string; icon: string; }
interface TrendPoint  { date: string; total: number; label: string; }

const CARBON_THRESHOLDS: Record<string, EquipmentThreshold> = {
  'Rafale F3-R': {
    s1: { green: 2000, yellow: 5000 }, s2: { green: 0.5, yellow: 2 }, s3: { green: 400, yellow: 1000 },
    total: { green: 2500, yellow: 6000 },
    scopes: [{ name: 'S1 - Vol', green: 2000, yellow: 5000 }, { name: 'S2 - Sol', green: 0.5, yellow: 2 }, { name: 'S3 - Amont', green: 400, yellow: 1000 }],
  },
  'Airbus A320neo': {
    s1: { green: 12000, yellow: 20000 }, s2: { green: 5, yellow: 15 }, s3: { green: 3000, yellow: 5000 },
    total: { green: 15000, yellow: 25000 },
    scopes: [{ name: 'S1 - Vol', green: 12000, yellow: 20000 }, { name: 'S2 - Sol', green: 5, yellow: 15 }, { name: 'S3 - Amont', green: 3000, yellow: 5000 }],
  },
  'Mercedes Actros 18T': {
    s1: { green: 75, yellow: 125 }, s2: { green: 2, yellow: 8 }, s3: { green: 15, yellow: 25 },
    total: { green: 90, yellow: 150 },
    scopes: [{ name: 'S1 - Route', green: 75, yellow: 125 }, { name: 'S2 - Entrepot', green: 2, yellow: 8 }, { name: 'S3 - Logis.', green: 15, yellow: 25 }],
  },
};

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ChatbotComponent, AnalyticsComponent],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.scss'],
  changeDetection: ChangeDetectionStrategy.Default,
})
export class DashboardComponent implements OnInit, OnDestroy {

  private destroy$     = new Subject<void>();
  private toastCounter = 0;
  readonly Math        = Math;

  activeView: 'welcome' | 'calculator' | 'history' | 'analytics' | 'profile' = 'welcome';
  currentUser: User = { id: 0, name: 'Chargement...', emailContact: '', role: 'USER', companyName: '' };

  sectors:        Sector[] = [];
  sectorsLoading  = false;

  calcSector!:     Sector;
  calcEquipment!:  Equipment;
  calcStep         = 1;
  calcQuantity     = 1;
  calcInputs: Record<string, number> = {};
  calcResults: CalculationResult | null = null;
  calcLoading      = false;
  selectedCategory = '';
  selectedScopes:  boolean[] = [];

  equipmentSearch      = '';
  selectedManufacturer = '';

  history:         CalculationResult[] = [];
  filteredHistory: CalculationResult[] = [];
  selectedHistory: CalculationResult | null = null;
  historyLoading   = false;
  historyPage      = 0;
  historyTotal     = 0;
  showHistoryStats  = false;
  historyDateFrom   = '';
  historyDateTo     = '';
  historySector     = '';

  profileForm!:    FormGroup;
  profileEditing   = false;
  profileLoading   = false;
  profileMessage   = '';
  profileError     = '';

  pwdResetLoading = false;
  pwdResetMessage = '';
  pwdResetError   = '';

  showImpactCard = true;
  trendPercent   = 0;
  error          = '';
  success        = '';
  toasts:        Toast[] = [];

  showOnboarding = false;
  showGlossary   = false;
  pdfExporting   = false;
  trendPoints:   TrendPoint[] = [];
  modalHistory:  CalculationResult | null = null;

  analytics = {
    totalEmissions: 0, avgPerCalc: 0, greenRatio: 0,
    greenCount: 0, yellowCount: 0, redCount: 0, hasData: false,
    trend:  { line: '', area: '', dots: [] as { x:number;y:number;v:number;label:string }[], max:0, yTicks:[] as {y:number;v:number}[] },
    donut:  { segments: [] as {dash:string;offset:number;color:string}[], s1:0,s2:0,s3:0,total:0,pct1:0,pct2:0,pct3:0 },
    sectors: [] as { name:string;icon:string;total:number;pct:number }[],
  };

  aiRecommendations: AiRecommendationResponse | null = null;
  aiLoading = false;
  aiError   = '';
  historyAiMap     = new Map<number, AiRecommendationResponse>();
  historyAiLoading = new Map<number, boolean>();
  historyAiError   = new Map<number, string>();

  @ViewChild('scopeChartCanvas') scopeChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('homeTrendCanvas')  homeTrendCanvas!:  ElementRef<HTMLCanvasElement>;

  constructor(
    private fb:            FormBuilder,
    private authService:   AuthService,
    private tokenService:  TokenService,
    private userService:   UserService,
    private sectorService: SectorService,
    private calcService:   CalculationService,
    private groqService:   GroqService,
    private cdr:           ChangeDetectorRef,
    private ngZone:        NgZone,
    private router:        Router,
    private http:          HttpClient,
  ) {}

  ngOnInit(): void {
    this.loadUserProfile();
    this.loadSectors();
    this.loadHistory();
    this.profileForm = this.fb.group({
      name:         ['', Validators.required],
      emailContact: ['', [Validators.required, Validators.email]],
      companyName:  [''],
    });
    if (!localStorage.getItem('ecopulse_visited')) {
      this.showOnboarding = true;
      localStorage.setItem('ecopulse_visited', '1');
    }
  }

  get firstName(): string {
    if (this.currentUser.name && this.currentUser.name !== 'Chargement...') {
      return this.currentUser.name.split(' ')[0];
    }
    return 'Invité';
  }

  ngOnDestroy(): void { this.destroy$.next(); this.destroy$.complete(); }

  showToast(type: Toast['type'], message: string, duration = 3500): void {
    const icons: Record<Toast['type'], string> = { success:'✅', error:'❌', warning:'⚠️', info:'ℹ️' };
    const id = ++this.toastCounter;
    this.toasts.push({ id, type, message, icon: icons[type] });
    this.cdr.detectChanges();
    setTimeout(() => this.dismissToast(id), duration);
  }
  dismissToast(id: number): void { this.toasts = this.toasts.filter(t => t.id !== id); this.cdr.detectChanges(); }
  closeOnboarding(): void { this.showOnboarding = false; }
  openGlossary():   void  { this.showGlossary   = true;  }
  closeGlossary():  void  { this.showGlossary   = false; }

  // ---------------------------------------------------------------------------
  // Réinitialisation du mot de passe (via email)
  // ---------------------------------------------------------------------------
  requestPasswordReset(): void {
    this.pwdResetLoading = true;
    this.pwdResetMessage = '';
    this.pwdResetError   = '';
    this.http.post('http://localhost:9091/api/auth/forgot-password', { email: this.currentUser.emailContact })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.pwdResetLoading = false;
          this.pwdResetMessage = '✅ Email envoyé ! Vérifiez votre boîte mail pour réinitialiser votre mot de passe.';
          this.showToast('success', '📧 Email de réinitialisation envoyé !');
          this.cdr.detectChanges();
        },
        error: () => {
          this.pwdResetLoading = false;
          this.pwdResetError   = '❌ Erreur lors de l\'envoi. Réessayez.';
          this.showToast('error', '❌ Erreur envoi email.');
          this.cdr.detectChanges();
        }
      });
  }

  // ---------------------------------------------------------------------------
  // IA & Recommandations
  // ---------------------------------------------------------------------------
  private loadAiRecommendations(res: CalculationResult): void {
    this.ngZone.run(() => { this.aiLoading = true; this.aiRecommendations = null; this.aiError = ''; this.cdr.detectChanges(); });
    const req: AiRecommendationRequest = {
      sectorName: this.calcSector.name, sectorDescription: this.calcSector.description ?? '',
      equipmentName: this.calcEquipment.name, quantity: this.calcQuantity,
      scope1: res.scope1, scope2: res.scope2, scope3: res.scope3, total: res.total, zone: this.totalZone,
    };
    this.groqService.getAndSaveRecommendations(res.id, req).pipe(takeUntil(this.destroy$)).subscribe({
      next: ai => this.ngZone.run(() => {
        this.aiRecommendations = ai; this.aiLoading = false;
        if (this.calcResults) this.calcResults.aiRecommendationsJson = JSON.stringify(ai);
        this.showToast('success', `🤖 ${ai.recommendations.length} recommandations IA générées !`, 4000);
        this.cdr.detectChanges();
      }),
      error: () => this.ngZone.run(() => {
        this.aiLoading = false; this.aiError = 'Analyse IA indisponible.';
        this.showToast('warning', '⚠️ Recommandations IA indisponibles.', 4000);
        this.cdr.detectChanges();
      }),
    });
  }

  resetAi(): void { this.aiRecommendations = null; this.aiLoading = false; this.aiError = ''; }
  isHistoryAiLoading(id: number): boolean { return this.historyAiLoading.get(id) ?? false; }
  getHistoryAiReco(id: number): AiRecommendationResponse | null { return this.historyAiMap.get(id) ?? null; }
  getHistoryAiError(id: number): string { return this.historyAiError.get(id) ?? ''; }

  loadSavedAiRecommendations(h: CalculationResult): void {
    if (!h.aiRecommendationsJson) return;
    try { this.historyAiMap.set(h.id, JSON.parse(h.aiRecommendationsJson)); this.cdr.detectChanges(); }
    catch { this.historyAiError.set(h.id, 'Erreur chargement recommandations.'); this.cdr.detectChanges(); }
  }

  loadHistoryAiRecommendations(h: CalculationResult): void {
    const id = h.id;
    if (this.historyAiLoading.get(id)) return;
    this.historyAiLoading.set(id, true); this.historyAiError.set(id, ''); this.historyAiMap.delete(id); this.cdr.detectChanges();
    const req: AiRecommendationRequest = {
      sectorName: h.sectorName ?? '', sectorDescription: '', equipmentName: h.equipmentName ?? '',
      quantity: h.quantity, scope1: h.scope1, scope2: h.scope2, scope3: h.scope3, total: h.total, zone: this.getHistoryZone(h),
    };
    this.groqService.getAndSaveRecommendations(h.id, req).pipe(takeUntil(this.destroy$)).subscribe({
      next: ai => this.ngZone.run(() => {
        this.historyAiMap.set(id, ai); this.historyAiLoading.set(id, false);
        h.aiRecommendationsJson = JSON.stringify(ai);
        this.showToast('success', `🤖 ${ai.recommendations.length} recommandations IA générées !`, 4000);
        this.cdr.detectChanges();
      }),
      error: () => this.ngZone.run(() => {
        this.historyAiLoading.set(id, false); this.historyAiError.set(id, 'Analyse IA indisponible.');
        this.showToast('warning', '⚠️ Recommandations IA indisponibles.', 4000);
        this.cdr.detectChanges();
      }),
    });
  }

  getUrgencyLabel(u: string): string { return ({ low:'🟢 Faible',medium:'🟡 Modéré',high:'🔴 Élevé',critical:'🚨 Critique' } as any)[u] ?? u; }
  getUrgencyClass(u: string): string { return ({ low:'ai-urgency--low',medium:'ai-urgency--medium',high:'ai-urgency--high',critical:'ai-urgency--critical' } as any)[u] ?? ''; }
  getScopeLabel(s: string): string   { return ({ scope1:'Scope 1',scope2:'Scope 2',scope3:'Scope 3',global:'Global' } as any)[s] ?? s; }
  getTimeframeClass(t: string): string { if (!t) return ''; if (t.includes('court')) return 'short'; if (t.includes('long')) return 'long'; return 'medium'; }

  // ---------------------------------------------------------------------------
  // CALCULATEUR
  // ---------------------------------------------------------------------------
  openSectorCalculator(sector: Sector): void {
    this.calcSector = sector; this.calcStep = 1; this.calcResults = null;
    this.calcEquipment = undefined!; this.selectedCategory = '';
    this.selectedScopes = sector.scopes?.map(() => true) ?? [];
    this.calcQuantity = 1; this.activeView = 'calculator';
    this.trendPercent = 0; this.error = '';
    this.equipmentSearch = ''; this.selectedManufacturer = '';
    this.resetAi();
  }

  goToStep(step: number): void {
    if (step === 1) { this.calcStep = 1; return; }
    if (step === 2 && this.hasCalcEquipment) { this.calcStep = 2; return; }
    if (step === 3 && this.hasCalcEquipment && this.anyScopeSelected()) { this.calcStep = 3; return; }
  }

  isStepDone(step: number): boolean {
    if (step === 1) return this.hasCalcEquipment;
    if (step === 2) return this.hasCalcEquipment && this.anyScopeSelected() && this.calcStep > 2;
    if (step === 3) return this.hasCalcResults;
    return false;
  }

  isStepClickable(step: number): boolean {
    if (step === 1) return true;
    if (step === 2) return this.hasCalcEquipment;
    if (step === 3) return this.hasCalcEquipment && this.anyScopeSelected();
    return false;
  }

  get stepProgressPct(): number { return ((this.calcStep - 1) / 3) * 100; }

  getCategories(): string[] {
    if (!this.calcSector?.equipments) return [];
    return [...new Set(this.calcSector.equipments.map(e => e.category))];
  }

  getEquipmentsByCategory(cat: string): Equipment[] {
    return this.calcSector?.equipments?.filter(e => e.category === cat) ?? [];
  }

  selectCategory(cat: string): void { this.selectedCategory = cat; this.equipmentSearch = ''; this.selectedManufacturer = ''; }

  getManufacturers(): string[] {
    if (!this.calcSector?.equipments) return [];
    return [...new Set(this.calcSector.equipments.map(e => e.manufacturer).filter(Boolean))];
  }

  getFilteredEquipments(): Equipment[] {
    if (!this.selectedCategory || !this.calcSector?.equipments) return [];
    let list = this.calcSector.equipments.filter(e => e.category === this.selectedCategory);
    if (this.equipmentSearch.trim()) {
      const q = this.equipmentSearch.toLowerCase();
      list = list.filter(e => e.name.toLowerCase().includes(q) || (e.manufacturer ?? '').toLowerCase().includes(q) || (e.subcategory ?? '').toLowerCase().includes(q));
    }
    if (this.selectedManufacturer) list = list.filter(e => e.manufacturer === this.selectedManufacturer);
    return list;
  }

  get filteredEquipmentCount(): number { return this.getFilteredEquipments().length; }
  get totalEquipmentCount(): number {
    if (!this.selectedCategory || !this.calcSector?.equipments) return 0;
    return this.calcSector.equipments.filter(e => e.category === this.selectedCategory).length;
  }

  clearEquipmentSearch(): void { this.equipmentSearch = ''; this.selectedManufacturer = ''; }

  onEquipmentSelect(eq: Equipment): void {
    this.calcEquipment = eq;
    this.calcInputs    = { ...(eq.presetValues ?? {}) };
    this.calcResults   = null;
    this.trendPercent  = 0;
    this.resetAi();
  }

  isScopeSelected(i: number): boolean { return this.selectedScopes[i] ?? false; }
  toggleScope(i: number): void { this.selectedScopes[i] = !this.selectedScopes[i]; }
  anyScopeSelected(): boolean { return this.selectedScopes.some(Boolean); }

  changeQuantity(delta: number): void {
    this.calcQuantity = Math.max(1, Math.min(9999, this.calcQuantity + delta));
  }

  getCalcVariables(): { key: string; description: string; hasPreset: boolean }[] {
    if (!this.hasCalcEquipment || !this.calcSector) return [];
    const varMap = new Map<string, string>();
    this.calcSector.scopes.forEach((sc: ScopeDef, i: number) => {
      if (!this.isScopeSelected(i)) return;
      const vars: ScopeVariable[] = sc.vars ?? sc.variables ?? [];
      vars.forEach(v => { if (v.key && !varMap.has(v.key)) varMap.set(v.key, v.description ?? v.desc ?? v.key); });
    });
    if (varMap.size === 0 && this.calcEquipment.presetValues) {
      Object.keys(this.calcEquipment.presetValues).forEach(k => { if (!varMap.has(k)) varMap.set(k, k); });
    }
    varMap.forEach((desc, key) => {
      if (!(key in this.calcInputs)) {
        const preset = this.calcEquipment.presetValues?.[key];
        this.calcInputs[key] = preset !== undefined ? preset : 0;
      }
    });
    return Array.from(varMap.entries()).map(([key, description]) => ({
      key, description, hasPreset: key in (this.calcEquipment.presetValues ?? {}),
    }));
  }

  // ---------------------------------------------------------------------------
  // CALCULATE (avec nettoyage et normalisation des variables)
  // ---------------------------------------------------------------------------
  calculate(): void {
    if (!this.hasCalcEquipment || !this.anyScopeSelected()) return;
    this.calcLoading = true;
    this.error = '';

    const selectedScopes: number[] = this.selectedScopes
      .map((checked, i) => (checked ? i : -1))
      .filter(i => i >= 0);

    // Collecter toutes les clés valides depuis les scopes sélectionnés
    const validKeys = new Set<string>();
    this.calcSector.scopes.forEach((sc: ScopeDef, i: number) => {
      if (!this.isScopeSelected(i)) return;
      const vars: ScopeVariable[] = sc.vars ?? sc.variables ?? [];
      vars.forEach(v => { if (v.key) validKeys.add(v.key); });
    });
    if (validKeys.size === 0 && this.calcEquipment.presetValues) {
      Object.keys(this.calcEquipment.presetValues).forEach(k => validKeys.add(k));
    }

    const sanitizedInputs: Record<string, number> = {};

    // 1. PresetValues
    if (this.calcEquipment.presetValues) {
      Object.entries(this.calcEquipment.presetValues).forEach(([k, v]) => {
        if (validKeys.has(k) && v !== undefined && v !== null) {
          sanitizedInputs[k] = Number(v);
        }
      });
    }

    // 2. Inputs utilisateur (écrasent les preset)
    Object.entries(this.calcInputs).forEach(([k, v]) => {
      if (validKeys.has(k) && typeof v === 'number' && !isNaN(v) && isFinite(v)) {
        sanitizedInputs[k] = v;
      }
    });

    // 3. Valeurs manquantes à 0
    validKeys.forEach(key => {
      if (!(key in sanitizedInputs)) sanitizedInputs[key] = 0;
    });

    console.log('=== VARIABLES ENVOYÉES AU BACKEND ===');
    Object.entries(sanitizedInputs).forEach(([k, v]) => console.log(`  ${k} = ${v}`));

    const payload: CalculationRequest = {
      sectorId:       this.calcSector.id,
      equipmentId:    this.calcEquipment.id,
      quantity:       this.calcQuantity,
      selectedScopes,
      inputs:         sanitizedInputs,
    };

    console.log('=== REQUÊTE CALCUL ===', payload);

    this.calcService.calculate(payload).pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: CalculationResult) => {
        this.calcResults  = res;
        this.calcStep     = 4;
        this.calcLoading  = false;
        this.loadHistory();
        this.updateTrend();
        this.animateZoneChange(this.totalZone);
        this.cdr.detectChanges();
        setTimeout(() => this.drawSimpleChart(), 0);
        const zoneMsg = this.totalZone === 'green'
          ? `✅ Zone verte — ${res.total.toFixed(2)} tCO2e`
          : this.totalZone === 'yellow'
          ? `⚠️ Zone jaune — ${res.total.toFixed(2)} tCO2e`
          : `🔴 Zone critique — ${res.total.toFixed(2)} tCO2e`;
        this.showToast(
          this.totalZone === 'green' ? 'success' : this.totalZone === 'yellow' ? 'warning' : 'error',
          zoneMsg
        );
        this.loadAiRecommendations(res);
      },
      error: (err: any) => {
        this.error       = err?.error?.message ?? 'Erreur lors du calcul. Vérifiez les paramètres.';
        this.calcLoading = false;
        this.showToast('error', '❌ Erreur lors du calcul.');
        this.cdr.detectChanges();
      },
    });
  }

  // ---------------------------------------------------------------------------
  // EXPORT PDF (inchangé)
  // ---------------------------------------------------------------------------
  async exportResultToPdf(result: CalculationResult): Promise<void> {
    // ... (contenu inchangé) ...
  }

  async exportResultsPdf(): Promise<void> { if (this.calcResults) await this.exportResultToPdf(this.calcResults); }
  goBackToModify(): void { this.calcStep = 3; }

  backToHome(): void {
    this.activeView = 'welcome'; this.calcResults = null; this.calcStep = 1; this.error = '';
    this.resetAi(); setTimeout(() => this.drawHomeTrendChart(), 100);
  }

  // ---------------------------------------------------------------------------
  // ZONES CARBONE (inchangé)
  // ---------------------------------------------------------------------------
  // ... (toutes les méthodes getZone, getHistoryZone, etc. sont identiques à votre code existant) ...

  // ---------------------------------------------------------------------------
  // GRAPHIQUES (inchangés)
  // ---------------------------------------------------------------------------
  // ... (buildTrendPoints, buildAnalytics, drawHomeTrendChart, drawSimpleChart) ...

  // ---------------------------------------------------------------------------
  // HISTORIQUE (inchangé)
  // ---------------------------------------------------------------------------
  loadHistory(): void {
    this.historyLoading = true;
    this.calcService.getHistory(this.historyPage).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        this.history = res.content; this.historyTotal = res.totalElements;
        this.applyFilters(); this.buildTrendPoints();
        this.historyLoading = false; this.cdr.detectChanges();
      },
      error: () => { this.historyLoading = false; },
    });
  }

  applyDateFilter(): void { this.applyFilters(); }
  resetFilters(): void { this.historyDateFrom=''; this.historyDateTo=''; this.historySector=''; this.applyFilters(); }

  private applyFilters(): void {
    if (!this.historyDateFrom && !this.historyDateTo && !this.historySector) { this.filteredHistory = [...this.history]; return; }
    const from = this.historyDateFrom ? new Date(this.historyDateFrom) : null;
    const to   = this.historyDateTo   ? new Date(this.historyDateTo + 'T23:59:59') : null;
    this.filteredHistory = this.history.filter(h => {
      const d = new Date(h.calculatedAt);
      return (!from || d >= from) && (!to || d <= to) && (!this.historySector || h.sectorName === this.historySector);
    });
  }

  showHistoryDetails(h: CalculationResult): void {
    if (this.selectedHistory?.id === h.id) { this.selectedHistory = null; this.showHistoryStats = false; }
    else { this.selectedHistory = h; this.showHistoryStats = true; }
  }

  deleteHistoryEntry(id: number): void {
    this.calcService.deleteById(id).pipe(takeUntil(this.destroy$)).subscribe(() => {
      if (this.selectedHistory?.id === id) { this.selectedHistory = null; this.showHistoryStats = false; }
      this.showToast('success', '🗑 Entrée supprimée');
      this.loadHistory();
    });
  }

  clearHistory(): void {
    if (!confirm('Supprimer tout l\'historique ?')) return;
    this.calcService.clearHistory().pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.history=[]; this.filteredHistory=[]; this.historyTotal=0;
      this.selectedHistory=null; this.showHistoryStats=false; this.trendPoints=[];
      this.showToast('success', '🗑 Historique effacé'); this.cdr.detectChanges();
    });
  }

  prevPage(): void { if (this.historyPage > 0) { this.historyPage--; this.loadHistory(); } }
  nextPage(): void { this.historyPage++; this.loadHistory(); }

  openHistoryModal(calc: CalculationResult): void {
    this.modalHistory = calc;
    if (calc.aiRecommendationsJson && !this.getHistoryAiReco(calc.id)) this.loadSavedAiRecommendations(calc);
    document.body.style.overflow = 'hidden';
  }
  closeModal(): void { this.modalHistory = null; document.body.style.overflow = ''; }

  getSectorIcon(sectorName: string): string {
    return this.sectors.find(s => s.name === sectorName)?.icon || '🏭';
  }

  // ---------------------------------------------------------------------------
  // PROFIL (inchangé)
  // ---------------------------------------------------------------------------
  enableProfileEdit(): void {
    this.profileForm.patchValue({ name: this.currentUser.name, emailContact: this.currentUser.emailContact, companyName: this.currentUser.companyName ?? '' });
    this.profileEditing = true; this.profileError = ''; this.profileMessage = '';
  }
  cancelProfileEdit(): void { this.profileEditing = false; }

  saveProfile(): void {
    if (this.profileForm.invalid) return;
    this.profileLoading = true; this.profileError = '';
    const val = this.profileForm.value;
    this.userService.update(this.currentUser.id, { name: val.name, emailContact: val.emailContact, companyName: val.companyName })
      .pipe(takeUntil(this.destroy$)).subscribe({
        next: (u: User) => { this.currentUser=u; this.profileEditing=false; this.profileLoading=false; this.profileMessage='Profil mis à jour.'; this.showToast('success','✅ Profil mis à jour !'); this.cdr.detectChanges(); },
        error: (err: any) => { this.profileError=err?.error?.message??'Erreur.'; this.profileLoading=false; this.showToast('error','❌ Erreur mise à jour profil.'); this.cdr.detectChanges(); },
      });
  }

  // ---------------------------------------------------------------------------
  // NAVIGATION & UTILITAIRES
  // ---------------------------------------------------------------------------
  setView(view: 'welcome'|'calculator'|'history'|'analytics'|'profile'): void {
    this.activeView = view; this.error=''; this.success='';
    if (view === 'history') this.loadHistory();
    if (view === 'welcome') setTimeout(() => this.drawHomeTrendChart(), 100);
    if (view !== 'profile') { this.pwdResetMessage = ''; this.pwdResetError = ''; }
  }

  logout(): void { this.authService.logout(); this.router.navigate(['/home']); }

  getInitials(name: string): string {
    if (!name || name === 'Chargement...') return '?';
    return name.trim().split(' ').map(p => p.charAt(0)).join('').toUpperCase().substring(0, 2);
  }

  trackById(_i: number, item: any): number { return item.id; }
  getRange(_k: string): any { return null; }
  isOutOfRange(_k: string, _v: number): boolean { return false; }

  readonly SCOPE_PLAIN = [
    { emoji:'🔥', tag:'Émissions directes',   plain:'Ce que votre équipement rejette directement (carburant brûlé, combustion sur place).' },
    { emoji:'⚡', tag:'Énergie achetée',       plain:'Les émissions liées à l\'électricité ou la chaleur que vous achetez.' },
    { emoji:'🔗', tag:'Chaîne de valeur',      plain:'Tout le reste : fabrication, transport, fournisseurs, fin de vie.' },
  ];
  scopePlain(i: number) { return this.SCOPE_PLAIN[i] ?? this.SCOPE_PLAIN[0]; }

  zoneMeaning(zone: CarbonZone): { emoji:string; title:string; text:string } {
    if (zone === 'green')  return { emoji:'🟢', title:'Faible impact', text:'Bravo ! Vos émissions sont sous les seuils de référence. Continuez ainsi.' };
    if (zone === 'yellow') return { emoji:'🟡', title:'Impact moyen',  text:'C\'est correct, mais il reste de la marge pour réduire vos émissions.' };
    return { emoji:'🔴', title:'Impact élevé', text:'Attention : émissions importantes. Des actions correctives sont recommandées.' };
  }
  zoneShort(zone: CarbonZone): string { return zone === 'green' ? 'Faible' : zone === 'yellow' ? 'Moyen' : 'Élevé'; }

  getEquivalents(): { trees:number; carKm:number; homes:number; flights:number } {
    const t = this.resTotal;
    return { trees: Math.round(t*50), carKm: Math.round(t*5000), homes: Math.max(0,Math.round(t/5)), flights: Math.max(0,Math.round(t/1.7)) };
  }

  get hasCalcResults():   boolean { return this.calcResults !== null; }
  get hasCalcSector():    boolean { return !!this.calcSector; }
  get hasCalcEquipment(): boolean { return !!this.calcEquipment; }

  get resScope1(): number { return this.calcResults?.scope1 ?? 0; }
  get resScope2(): number { return this.calcResults?.scope2 ?? 0; }
  get resScope3(): number { return this.calcResults?.scope3 ?? 0; }
  get resTotal():  number { return this.calcResults?.total  ?? 0; }

  get resFlex1(): number { return this.resTotal > 0 ? this.resScope1/this.resTotal : 0; }
  get resFlex2(): number { return this.resTotal > 0 ? this.resScope2/this.resTotal : 0; }
  get resFlex3(): number { return this.resTotal > 0 ? this.resScope3/this.resTotal : 0; }

  get resPct1(): number { return this.resTotal > 0 ? (this.resScope1/this.resTotal)*100 : 0; }
  get resPct2(): number { return this.resTotal > 0 ? (this.resScope2/this.resTotal)*100 : 0; }
  get resPct3(): number { return this.resTotal > 0 ? (this.resScope3/this.resTotal)*100 : 0; }

  get totalCalcs():  number              { return this.historyTotal; }
  get recentCalcs(): CalculationResult[] { return this.history.slice(0, 5); }
  get hasTrendData(): boolean            { return this.trendPoints.some(p => p.total > 0); }

  private loadUserProfile(): void {
    this.userService.getMe().pipe(takeUntil(this.destroy$)).subscribe({
      next: (u: User) => { this.currentUser = u; this.cdr.detectChanges(); },
      error: () => { this.currentUser = { id: 1, name: 'Utilisateur', emailContact: 'utilisateur@exemple.com', role: 'USER', companyName: 'Entreprise' }; this.cdr.detectChanges(); },
    });
  }

  private loadSectors(): void {
    this.sectorsLoading = true;
    this.sectorService.getAll().pipe(takeUntil(this.destroy$)).subscribe({
      next: s => { this.sectors = s; this.sectorsLoading = false; this.cdr.detectChanges(); },
      error: () => { this.sectorsLoading = false; },
    });
  }

  // ---------------------------------------------------------------------------
  // ZONES CARBONE (méthodes manquantes - ajoutées pour complétude)
  // ---------------------------------------------------------------------------
  private normalizeName(name: string): string {
    if (!name) return '';
    const trimmed = name.trim(); const n = trimmed.toLowerCase();
    if (CARBON_THRESHOLDS[trimmed]) return trimmed;
    for (const key of Object.keys(CARBON_THRESHOLDS)) { if (key.toLowerCase() === n) return key; }
    if (n.includes('rafale') || n.includes('f3-r') || n.includes('f3r')) return 'Rafale F3-R';
    if (n.includes('a320') || (n.includes('airbus') && n.includes('neo'))) return 'Airbus A320neo';
    if (n.includes('actros') || n.includes('18t')) return 'Mercedes Actros 18T';
    return trimmed;
  }

  get currentThreshold(): EquipmentThreshold | null {
    if (!this.hasCalcEquipment) return null;
    return CARBON_THRESHOLDS[this.normalizeName(this.calcEquipment.name)] ?? null;
  }

  private getZoneByLimits(value: number, green: number, yellow: number): CarbonZone {
    if (value < green) return 'green'; if (value <= yellow) return 'yellow'; return 'red';
  }

  getZone(value: number, type: 's1'|'s2'|'s3'|'total', equipmentName: string): CarbonZone {
    const thr = CARBON_THRESHOLDS[this.normalizeName(equipmentName)];
    if (thr) return this.getZoneByLimits(value, thr[type].green, thr[type].yellow);
    const sameEquip = this.history.filter(h => h.equipmentName === equipmentName && h.total > 0);
    if (sameEquip.length >= 3) {
      const vals = sameEquip.map(h => type === 'total' ? h.total : type === 's1' ? h.scope1 : type === 's2' ? h.scope2 : h.scope3).sort((a, b) => a - b);
      return this.getZoneByLimits(value, vals[Math.floor(vals.length * 0.33)], vals[Math.floor(vals.length * 0.66)]);
    }
    if (type === 'total' && this.history.length >= 2) {
      const positives = this.history.filter(h => h.total > 0);
      if (positives.length >= 2) {
        const avg = positives.reduce((s, h) => s + h.total, 0) / positives.length;
        return this.getZoneByLimits(value, avg * 0.6, avg * 1.2);
      }
    }
    if (type === 'total') { if (value < 100) return 'green'; if (value < 500) return 'yellow'; return 'red'; }
    const cur = this.calcResults?.total ?? 0;
    if (cur <= 0) return 'green';
    const ratio = value / cur;
    if (ratio < 0.4) return 'green'; if (ratio < 0.75) return 'yellow'; return 'red';
  }

  get totalZone(): CarbonZone {
    if (!this.calcResults || !this.hasCalcEquipment) return 'green';
    return this.getZone(this.calcResults.total, 'total', this.calcEquipment.name);
  }

  getScopeZone(scopeIndex: number): CarbonZone {
    if (!this.calcResults || !this.hasCalcEquipment) return 'green';
    const types: ('s1'|'s2'|'s3')[] = ['s1', 's2', 's3'];
    return this.getZone([this.resScope1, this.resScope2, this.resScope3][scopeIndex], types[scopeIndex], this.calcEquipment.name);
  }

  getZoneLabel(zone: CarbonZone): string {
    if (zone === 'green') return '🟢 SOBRE - Zone Verte';
    if (zone === 'yellow') return '🟡 STANDARD - Zone Jaune';
    return '🔴 CRITIQUE - Zone Rouge';
  }

  getThresholdIcon(zone: CarbonZone): string { return zone === 'green' ? '🟢' : zone === 'yellow' ? '🟡' : '🔴'; }

  getScopeNeedlePct(i: number): number {
    if (!this.calcResults) return 3;
    const vals = [this.resScope1, this.resScope2, this.resScope3];
    if (this.currentThreshold) return Math.min(97, Math.max(3, (vals[i] / (this.currentThreshold.scopes[i].yellow * 1.5)) * 100));
    const maxRef = Math.max(this.resScope1, this.resScope2, this.resScope3) * 2 || 1;
    return Math.min(97, Math.max(3, (vals[i] / maxRef) * 100));
  }

  get totalNeedlePct(): number {
    if (!this.calcResults) return 3;
    if (this.currentThreshold) return Math.min(97, Math.max(3, (this.calcResults.total / (this.currentThreshold.total.yellow * 1.5)) * 100));
    return Math.min(97, Math.max(3, (this.calcResults.total / ((this.calcResults.total * 2) || 1)) * 100));
  }

  getScopeColor(i: number): string { const z = this.getScopeZone(i); return z === 'green' ? '#22c55e' : z === 'yellow' ? '#f59e0b' : '#ef4444'; }
  getTotalColor(): string { const z = this.totalZone; return z === 'green' ? '#22c55e' : z === 'yellow' ? '#f59e0b' : '#ef4444'; }
  getScopeAriaLabel(i: number): string {
    const v = [this.resScope1, this.resScope2, this.resScope3][i];
    const z = this.getScopeZone(i);
    return `Scope ${i+1}, valeur ${v.toFixed(2)} tCO2e, impact ${z === 'green' ? 'faible' : z === 'yellow' ? 'modéré' : 'critique'}`;
  }

  getHistoryZone(h: CalculationResult): CarbonZone { return this.getZone(h.total, 'total', h.equipmentName ?? ''); }
  getHistoryZoneLabel(h: CalculationResult): string { return this.getZoneLabel(this.getHistoryZone(h)); }
  getHistoryThreshold(h: CalculationResult): EquipmentThreshold | null { return CARBON_THRESHOLDS[this.normalizeName(h.equipmentName ?? '')] ?? null; }
  getScopeValue(h: CalculationResult, i: number): number { return [h.scope1, h.scope2, h.scope3][i] ?? 0; }
  getHistoryScopeZone(h: CalculationResult, i: number): CarbonZone {
    return this.getZone(this.getScopeValue(h, i), (['s1','s2','s3'] as const)[i], h.equipmentName ?? '');
  }
  getHistoryNeedlePct(h: CalculationResult, i: number): number {
    const thr = this.getHistoryThreshold(h);
    if (thr) return Math.min(97, Math.max(3, (this.getScopeValue(h, i) / (thr.scopes[i].yellow * 1.5)) * 100));
    return Math.min(97, Math.max(3, (this.getScopeValue(h, i) / (Math.max(h.scope1, h.scope2, h.scope3) * 2 || 1)) * 100));
  }
  getHistoryTotalNeedlePct(h: CalculationResult): number {
    const thr = this.getHistoryThreshold(h);
    if (thr) return Math.min(97, Math.max(3, (h.total / (thr.total.yellow * 1.5)) * 100));
    return Math.min(97, Math.max(3, (h.total / (Math.max(...this.history.map(x => x.total), h.total) * 1.2 || 1)) * 100));
  }
  getHistoryScopeColor(h: CalculationResult, i: number): string {
    const z = this.getHistoryScopeZone(h, i);
    return z === 'green' ? '#22c55e' : z === 'yellow' ? '#f59e0b' : '#ef4444';
  }

  getDynamicActions(): ActionItem[] {
    const actions: ActionItem[] = [];
    if (!this.calcResults) return actions;
    const zones = [this.getScopeZone(0), this.getScopeZone(1), this.getScopeZone(2)];
    const msgs: Record<string, {hi: string; med: string}> = {
      '0': { hi: '🔴 Scope 1 critique : réduisez la consommation directe.', med: '🟡 Scope 1 modéré : optimisez l\'efficacité énergétique.' },
      '1': { hi: '🔴 Scope 2 critique : passez à l\'électricité verte.',    med: '🟡 Scope 2 modéré : auditez vos équipements électriques.' },
      '2': { hi: '🔴 Scope 3 critique : révisez votre chaîne d\'approvisionnement.', med: '🟡 Scope 3 modéré : engagez vos fournisseurs clés.' },
    };
    zones.forEach((z, i) => {
      if (z === 'red') actions.push({ priority: 'high', text: msgs[String(i)].hi });
      else if (z === 'yellow') actions.push({ priority: 'medium', text: msgs[String(i)].med });
    });
    if (!actions.length) actions.push({ priority: 'low', text: '✅ Tous les scopes sont en zone verte. Continuez !' });
    return actions.slice(0, 3);
  }

  getCarbonEquivalent(): { trees: number; cars: number } {
    return { trees: Math.round(this.resTotal * 50), cars: Math.round(this.resTotal * 5000) };
  }

  private updateTrend(): void {
    if (!this.calcEquipment || !this.calcResults) return;
    const previous = this.history
      .filter(h => h.equipmentName === this.calcEquipment.name && h.id !== this.calcResults?.id)
      .sort((a, b) => new Date(b.calculatedAt).getTime() - new Date(a.calculatedAt).getTime())[0];
    this.trendPercent = previous && previous.total > 0 ? ((this.calcResults.total - previous.total) / previous.total) * 100 : 0;
  }

  animateZoneChange(_zone: CarbonZone): void {
    const el = document.querySelector('.zone-verdict');
    if (el) { el.classList.add('zone-flash'); setTimeout(() => el.classList.remove('zone-flash'), 400); }
  }

  // ---------------------------------------------------------------------------
  // GRAPHIQUES (implémentations minimales)
  // ---------------------------------------------------------------------------
  private buildTrendPoints(): void {
    if (!this.history.length) return;
    const grouped = new Map<string, number[]>();
    const now = new Date();
    this.history.forEach(h => {
      const diffDays = Math.floor((now.getTime() - new Date(h.calculatedAt).getTime()) / 86400000);
      const bucket = String(Math.min(7, Math.floor(diffDays / 7)));
      if (!grouped.has(bucket)) grouped.set(bucket, []);
      grouped.get(bucket)!.push(h.total);
    });
    const points: TrendPoint[] = [];
    for (let w = 7; w >= 0; w--) {
      const vals = grouped.get(String(w)) ?? [];
      const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
      const d = new Date(now); d.setDate(d.getDate() - w * 7);
      points.push({ date: d.toISOString(), total: avg, label: `S-${w === 0 ? 'cur' : w}` });
    }
    this.trendPoints = points;
    setTimeout(() => this.drawHomeTrendChart(), 0);
    this.buildAnalytics();
  }

  private buildAnalytics(): void {
    const hist = this.history ?? [];
    const a = this.analytics;
    a.totalEmissions = hist.reduce((s, h) => s + (h.total || 0), 0);
    a.avgPerCalc     = hist.length ? a.totalEmissions / hist.length : 0;
    a.greenCount     = hist.filter(h => this.getHistoryZone(h) === 'green').length;
    a.yellowCount    = hist.filter(h => this.getHistoryZone(h) === 'yellow').length;
    a.redCount       = hist.filter(h => this.getHistoryZone(h) === 'red').length;
    a.greenRatio     = hist.length ? (a.greenCount / hist.length) * 100 : 0;
    a.hasData        = hist.length > 0;
    this.buildTrendSvg();
    const s1 = hist.reduce((s, h) => s + (h.scope1 || 0), 0);
    const s2 = hist.reduce((s, h) => s + (h.scope2 || 0), 0);
    const s3 = hist.reduce((s, h) => s + (h.scope3 || 0), 0);
    const tot = s1 + s2 + s3;
    const C = 2 * Math.PI * 58;
    const fracs = tot > 0 ? [s1/tot, s2/tot, s3/tot] : [0, 0, 0];
    let off = 0;
    a.donut = {
      segments: fracs.map((f, i) => { const l = f*C; const seg = {dash:`${l} ${C-l}`,offset:-off,color:['#f59e0b','#3b82f6','#8b5cf6'][i]}; off+=l; return seg; }),
      s1, s2, s3, total: tot,
      pct1: tot ? (s1/tot)*100 : 0, pct2: tot ? (s2/tot)*100 : 0, pct3: tot ? (s3/tot)*100 : 0,
    };
    const bySector = new Map<string, number>();
    hist.forEach(h => { const k = h.sectorName || '—'; bySector.set(k, (bySector.get(k)||0) + (h.total||0)); });
    const maxSec = Math.max(...Array.from(bySector.values()), 1);
    a.sectors = Array.from(bySector.entries()).map(([name, total]) => ({ name, icon: this.getSectorIcon(name), total, pct: (total/maxSec)*100 })).sort((x, y) => y.total - x.total).slice(0, 6);
    this.cdr.detectChanges();
  }

  private buildTrendSvg(): void {
    const W=720, H=240, pL=44, pR=16, pT=16, pB=28, plotW=W-pL-pR, plotH=H-pT-pB;
    const pts = this.trendPoints ?? [];
    const max = Math.max(...pts.map(p => p.total), 1);
    const coords = pts.map((p, i) => ({
      x: pL + (pts.length > 1 ? (i/(pts.length-1))*plotW : plotW/2),
      y: pT + plotH - (p.total/max)*plotH, v: p.total, label: p.label,
    }));
    let line = '';
    if (coords.length) {
      line = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
      for (let i=0; i<coords.length-1; i++) {
        const p0=coords[i-1]||coords[i], p1=coords[i], p2=coords[i+1], p3=coords[i+2]||p2;
        const c1x=p1.x+(p2.x-p0.x)/6, c1y=p1.y+(p2.y-p0.y)/6, c2x=p2.x-(p3.x-p1.x)/6, c2y=p2.y-(p3.y-p1.y)/6;
        line += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
      }
    }
    const area = coords.length ? `${line} L ${coords[coords.length-1].x.toFixed(1)} ${(pT+plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(pT+plotH).toFixed(1)} Z` : '';
    this.analytics.trend = { line, area, dots: coords, max, yTicks: [0,0.5,1].map(t => ({ y: pT+plotH-t*plotH, v: t*max })) };
  }

  private drawHomeTrendChart(): void {
    if (!this.homeTrendCanvas || !this.trendPoints.length) return;
    const canvas = this.homeTrendCanvas.nativeElement;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.getBoundingClientRect().width || 560, H = 120;
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.scale(dpr, dpr);
    const pts = this.trendPoints;
    const maxVal = Math.max(...pts.map(p => p.total), 1);
    const PAD = { t:10, b:24, l:10, r:10 };
    const cW = W - PAD.l - PAD.r, cH = H - PAD.t - PAD.b;
    ctx.clearRect(0, 0, W, H);
    const toX = (i: number) => PAD.l + (i / (pts.length-1)) * cW;
    const toY = (v: number) => PAD.t + cH - (v/maxVal) * cH;
    ctx.beginPath(); ctx.moveTo(toX(0), toY(pts[0].total));
    pts.forEach((p, i) => ctx.lineTo(toX(i), toY(p.total)));
    ctx.lineTo(toX(pts.length-1), H-PAD.b); ctx.lineTo(toX(0), H-PAD.b); ctx.closePath();
    ctx.fillStyle = 'rgba(14,124,74,0.08)'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(toX(0), toY(pts[0].total));
    pts.forEach((p, i) => ctx.lineTo(toX(i), toY(p.total)));
    ctx.strokeStyle = '#0e7c4a'; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
    pts.forEach((p, i) => {
      if (!p.total) return;
      ctx.beginPath(); ctx.arc(toX(i), toY(p.total), 3, 0, Math.PI*2);
      ctx.fillStyle = '#0e7c4a'; ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.font = '9px system-ui'; ctx.textAlign = 'center';
      ctx.fillText(p.label, toX(i), H-PAD.b+14);
    });
  }

  private drawSimpleChart(): void {
    if (!this.scopeChartCanvas || !this.calcResults) return;
    const canvas = this.scopeChartCanvas.nativeElement;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const W = rect.width || 560, H = rect.height || 200;
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.scale(dpr, dpr);
    const values = [this.resScope1, this.resScope2, this.resScope3];
    const colors = ['rgba(227,160,8,.85)', 'rgba(59,130,246,.85)', 'rgba(139,92,246,.85)'];
    const labels = ['Scope 1', 'Scope 2', 'Scope 3'];
    const thr = this.currentThreshold;
    const yellows = thr ? thr.scopes.map(s => s.yellow) : [0, 0, 0];
    const maxVal = Math.max(...values, ...yellows, 1);
    const PAD_L=52, PAD_R=16, PAD_T=16, PAD_B=32;
    const chartW = W-PAD_L-PAD_R, chartH = H-PAD_T-PAD_B;
    ctx.clearRect(0,0,W,H); ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,W,H);
    for (let t=0; t<=4; t++) {
      const y = PAD_T + chartH - (t/4)*chartH;
      const tickV = (t/4)*maxVal;
      const lbl = tickV >= 1000 ? (tickV/1000).toFixed(0)+'k' : tickV.toFixed(0);
      ctx.strokeStyle='rgba(0,0,0,.06)'; ctx.lineWidth=0.5;
      ctx.beginPath(); ctx.moveTo(PAD_L,y); ctx.lineTo(PAD_L+chartW,y); ctx.stroke();
      ctx.fillStyle='rgba(0,0,0,.4)'; ctx.font='10px system-ui'; ctx.textAlign='right';
      ctx.fillText(lbl, PAD_L-6, y+3.5);
    }
    const GROUP_W = chartW/3, BAR_W = GROUP_W*0.35;
    const toY = (v: number) => PAD_T + chartH - (Math.min(v,maxVal)/maxVal)*chartH;
    const toH = (v: number) => (Math.min(v,maxVal)/maxVal)*chartH;
    for (let i=0; i<3; i++) {
      const gx = PAD_L + i*GROUP_W, x0 = gx + (GROUP_W-BAR_W)/2;
      const bH = toH(values[i]), bY = toY(values[i]), r = Math.min(4, BAR_W/2);
      ctx.fillStyle = colors[i];
      ctx.beginPath(); ctx.moveTo(x0+r,bY); ctx.lineTo(x0+BAR_W-r,bY);
      ctx.quadraticCurveTo(x0+BAR_W,bY,x0+BAR_W,bY+r); ctx.lineTo(x0+BAR_W,bY+bH);
      ctx.lineTo(x0,bY+bH); ctx.lineTo(x0,bY+r); ctx.quadraticCurveTo(x0,bY,x0+r,bY);
      ctx.closePath(); ctx.fill();
      if (bH > 18) {
        const lbl = values[i]>=1000 ? (values[i]/1000).toFixed(1)+'k' : values[i].toFixed(1);
        ctx.fillStyle='rgba(0,0,0,.6)'; ctx.font='9px system-ui'; ctx.textAlign='center';
        ctx.fillText(lbl, x0+BAR_W/2, bY-4);
      }
      ctx.fillStyle='rgba(0,0,0,.4)'; ctx.font='10px system-ui'; ctx.textAlign='center';
      ctx.fillText(labels[i], gx+GROUP_W/2, H-PAD_B+16);
    }
  }
}