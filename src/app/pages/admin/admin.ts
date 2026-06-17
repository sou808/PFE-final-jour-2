import {
  Component, OnInit, ChangeDetectorRef,
  ViewChild, ElementRef, AfterViewChecked
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormsModule, ReactiveFormsModule,
  FormBuilder, FormGroup, Validators, FormArray
} from '@angular/forms';
import { HttpClient, HttpClientModule, HttpHeaders } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { Observable, Subject } from 'rxjs';
import Chart from 'chart.js/auto';

// ================================================================
// INTERFACES
// ================================================================
export interface User {
  id: number;
  name: string;
  emailContact: string;
  companyName: string;
  role: string;
}

export interface ScopeVariable {
  key: string;
  description: string;
}

export interface Scope {
  id?: number;
  scopeNumber: number;
  label: string;
  title: string;
  description: string;
  formula: string;
  unit: string;
  variables?: ScopeVariable[];
}

export interface EquipmentSpec {
  key: string;
  label: string;
  value: string;
  icon?: string;
}

export interface Equipment {
  id?: number;
  name: string;
  manufacturer: string;
  family: string;
  category: string;
  subcategory?: string;
  approxNote?: string;
  specs: EquipmentSpec[];
  presetValues: Record<string, number>;
}

export interface Sector {
  id?: number;
  name: string;
  description: string;
  icon: string;
  color: string;
  unitLabel: string;
  scopes: Scope[];
  equipments?: Equipment[];
}

export interface SectorStats {
  rank: number;
  sectorName: string;
  totalCalculations: number;
  totalCO2: number;
  averageCO2: number;
}

export interface ToastMessage {
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
  duration?: number;
}

// ================================================================
// TOAST SERVICE
// ================================================================
import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ToastService {
  private toastSubject = new Subject<ToastMessage | null>();
  toast$ = this.toastSubject.asObservable();

  success(message: string, duration = 3000): void {
    this.toastSubject.next({ type: 'success', message, duration });
    setTimeout(() => this.clear(), duration);
  }
  error(message: string, duration = 4000): void {
    this.toastSubject.next({ type: 'error', message, duration });
    setTimeout(() => this.clear(), duration);
  }
  info(message: string, duration = 3000): void {
    this.toastSubject.next({ type: 'info', message, duration });
    setTimeout(() => this.clear(), duration);
  }
  warning(message: string, duration = 3000): void {
    this.toastSubject.next({ type: 'warning', message, duration });
    setTimeout(() => this.clear(), duration);
  }
  private clear(): void { this.toastSubject.next(null); }
}

// ================================================================
// TOAST CONTAINER COMPONENT
// ================================================================
import { Component as ToastComponent } from '@angular/core';

@ToastComponent({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-container">
      <div *ngFor="let toast of toasts" class="toast toast-{{ toast.type }}">
        <span class="toast-icon">
          <span *ngIf="toast.type === 'success'">✅</span>
          <span *ngIf="toast.type === 'error'">❌</span>
          <span *ngIf="toast.type === 'info'">ℹ️</span>
          <span *ngIf="toast.type === 'warning'">⚠️</span>
        </span>
        <span class="toast-message">{{ toast.message }}</span>
      </div>
    </div>
  `,
  styles: [`
    .toast-container { position:fixed; top:20px; right:20px; z-index:10000;
      display:flex; flex-direction:column; gap:10px; }
    .toast { display:flex; align-items:center; gap:12px; padding:12px 16px;
      background:white; border-radius:8px;
      box-shadow:0 4px 12px rgba(0,0,0,.15); min-width:280px;
      animation:slideIn .3s ease; }
    @keyframes slideIn {
      from{ transform:translateX(100%); opacity:0; }
      to{ transform:translateX(0); opacity:1; }
    }
    .toast-success { border-left:4px solid #10b981; }
    .toast-error   { border-left:4px solid #ef4444; }
    .toast-info    { border-left:4px solid #3b82f6; }
    .toast-warning { border-left:4px solid #f59e0b; }
    .toast-icon    { font-size:18px; }
    .toast-message { flex:1; font-size:13px; color:#333; }
  `]
})
export class ToastContainerComponent {
  toasts: ToastMessage[] = [];
  constructor(private toastService: ToastService) {
    this.toastService.toast$.subscribe(toast => {
      if (toast) {
        this.toasts = [...this.toasts, toast];
        setTimeout(() => {
          this.toasts = this.toasts.filter(t => t !== toast);
        }, toast.duration || 3000);
      }
    });
  }
}

// ================================================================
// SERVICES
// ================================================================
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly BASE = 'http://localhost:9091/api';
  constructor(private http: HttpClient) {}

  getAll(): Promise<User[]> {
    return this.http.get<User[]>(`${this.BASE}/users`).toPromise() as Promise<User[]>;
  }
  create(data: any): Promise<User> {
    return this.http.post<User>(`${this.BASE}/auth/register`, data).toPromise() as Promise<User>;
  }
  update(id: number, data: any): Promise<User> {
    return this.http.put<User>(`${this.BASE}/users/${id}`, data).toPromise() as Promise<User>;
  }
  delete(id: number): Promise<void> {
    return this.http.delete<void>(`${this.BASE}/users/${id}`).toPromise() as Promise<void>;
  }
}

@Injectable({ providedIn: 'root' })
export class SectorService {
  private readonly BASE = 'http://localhost:9091/api/sectors';
  constructor(private http: HttpClient) {}

  getAll(): Promise<Sector[]> {
    return this.http.get<Sector[]>(this.BASE).toPromise() as Promise<Sector[]>;
  }
  getById(id: number): Promise<Sector> {
    return this.http.get<Sector>(`${this.BASE}/${id}`).toPromise() as Promise<Sector>;
  }
  create(sector: Partial<Sector>): Promise<Sector> {
    return this.http.post<Sector>(this.BASE, sector).toPromise() as Promise<Sector>;
  }
  update(id: number, sector: Partial<Sector>): Promise<Sector> {
    return this.http.put<Sector>(`${this.BASE}/${id}`, sector).toPromise() as Promise<Sector>;
  }
  delete(id: number): Promise<void> {
    return this.http.delete<void>(`${this.BASE}/${id}`).toPromise() as Promise<void>;
  }
  updateScopeFormula(sectorId: number, scopeNumber: number, formula: string): Promise<Scope> {
    return this.http.put<Scope>(
      `${this.BASE}/${sectorId}/scopes/${scopeNumber}`, { formula }
    ).toPromise() as Promise<Scope>;
  }
  addEquipment(sectorId: number, equipment: Partial<Equipment>): Promise<Equipment> {
    return this.http.post<Equipment>(
      `${this.BASE}/${sectorId}/equipments`, equipment
    ).toPromise() as Promise<Equipment>;
  }
  updateEquipment(sectorId: number, equipmentId: number, equipment: Partial<Equipment>): Promise<Equipment> {
    return this.http.put<Equipment>(
      `${this.BASE}/${sectorId}/equipments/${equipmentId}`, equipment
    ).toPromise() as Promise<Equipment>;
  }
  deleteEquipment(sectorId: number, equipmentId: number): Promise<void> {
    return this.http.delete<void>(
      `${this.BASE}/${sectorId}/equipments/${equipmentId}`
    ).toPromise() as Promise<void>;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly API = 'http://localhost:9091';
  constructor(private router: Router, private http: HttpClient) {}

  login(email: string, password: string): Observable<any> {
    return this.http.post(`${this.API}/api/auth/login`, { email, password });
  }
  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this.router.navigate(['/login']);
  }
  getCurrentUser(): any {
    const s = localStorage.getItem('user');
    return s ? JSON.parse(s) : null;
  }
  getToken(): string | null { return localStorage.getItem('token'); }
  isAuthenticated(): boolean { return !!localStorage.getItem('token'); }
  isAdmin(): boolean {
    const u = this.getCurrentUser();
    return u && u.role === 'ADMIN';
  }
  saveSession(token: string, user: any): void {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  }
}

// ================================================================
// TEMPLATES DE SPÉCIFICATIONS PAR SECTEUR
// ================================================================
const SECTOR_SPEC_TEMPLATES: Record<number, { key: string; label: string; placeholder: string }[]> = {
  1: [ // Aéronautique
    { key: 'engineType', label: 'Type de moteur', placeholder: 'Ex: CFM56' },
    { key: 'passengerCapacity', label: 'Capacité passagers', placeholder: 'Ex: 150' },
    { key: 'rangeKm', label: 'Autonomie (km)', placeholder: 'Ex: 5000' },
    { key: 'fuelConsumption', label: 'Consommation (L/100km)', placeholder: 'Ex: 3.5' },
    { key: 'maxTakeoffWeight', label: 'Poids max au décollage (kg)', placeholder: 'Ex: 70000' },
  ],
  2: [ // Transport / Logistique
    { key: 'loadCapacity', label: 'Capacité de charge (kg)', placeholder: 'Ex: 18000' },
    { key: 'fuelType', label: 'Type de carburant', placeholder: 'Ex: Diesel' },
    { key: 'co2Emission', label: 'Émission CO₂ (g/km)', placeholder: 'Ex: 800' },
    { key: 'volumeM3', label: 'Volume utile (m³)', placeholder: 'Ex: 60' },
  ],
  3: [ // Santé
    { key: 'medicalEquipment', label: 'Équipement médical', placeholder: 'Ex: Défibrillateur' },
    { key: 'sterilization', label: 'Stérilisation', placeholder: 'Ex: Autoclave' },
    { key: 'beds', label: 'Nombre de lits', placeholder: 'Ex: 4' },
    { key: 'specialty', label: 'Spécialité', placeholder: 'Ex: Urgences' },
  ],
};

// ================================================================
// ADMIN COMPONENT
// ================================================================
@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, FormsModule,
    RouterModule, HttpClientModule, ToastContainerComponent
  ],
  templateUrl: './admin.html',
  styleUrls: ['./admin.scss']
})
export class AdminComponent implements OnInit, AfterViewChecked {

  private readonly API = 'http://localhost:9091';

  activeMenu: 'users' | 'sectors' | 'analytics' | 'profile' = 'users';
  isLoading      = false;
  errorMessage   = '';
  successMessage = '';

  // ========== PROFILE / PASSWORD ADMIN ==========
  showPasswordForm    = false;
  passwordForm!: FormGroup;
  passwordChangeLoading = false;

  // ========== USERS ==========
  users: User[] = [];
  searchTerm = '';
  showUserModal = false;
  showDeleteUserModal = false;
  selectedUser: User | null = null;
  editingUser: User | null = null;
  userForm!: FormGroup;

  // ========== SECTORS ==========
  sectors: Sector[] = [];
  sectorsLoading = false;
  expandedSectors = new Set<number>();
  activeScopeIndex = new Map<number, number>();
  sectorForm!: FormGroup;
  editingSector: Sector | null = null;
  targetSector: Sector | null = null;
  showSectorModal = false;
  showDeleteSectorModal = false;

  // ========== FORMULA ==========
  showFormulaModal = false;
  currentSector: Sector | null = null;
  currentScope: Scope | null = null;
  formulaForm!: FormGroup;

  // ========== VARIABLE ==========
  showVariableModal = false;
  variableForm!: FormGroup;

  // ========== EQUIPMENT ==========
  showEquipmentModal = false;
  editingEquipment: Equipment | null = null;
  currentEquipmentSector: Sector | null = null;
  equipmentForm!: FormGroup;
  showDeleteEquipmentModal = false;
  equipmentToDelete: Equipment | null = null;
  sectorForEquipmentDelete: Sector | null = null;

  // ========== ANALYTICS ==========
  sectorRanking: SectorStats[] = [];
  analyticsLoading = false;
  totalCalculations = 0;
  totalCO2 = 0;
  averageCO2 = 0;
  totalUsers = 0;
  scope1Total = 0;
  scope2Total = 0;
  scope3Total = 0;

  // ========== VIEW EQUIPMENT ==========
  showViewEquipmentModal = false;
  viewEquipment: Equipment | null = null;
  viewSector: Sector | null = null;

  // ========== SPECS GROUP ==========
  specsGroup!: FormGroup;

  @ViewChild('donutCanvas') donutCanvas!: ElementRef<HTMLCanvasElement>;
  private donutChart: Chart | null = null;
  private donutPending = false;

  constructor(
    private userService: UserService,
    private sectorService: SectorService,
    private toast: ToastService,
    private authService: AuthService,
    private http: HttpClient,
    private router: Router,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {
    this.buildForms();
  }

  async ngOnInit(): Promise<void> {
    await this.loadUsers();
    this.loadSectors();
  }

  ngAfterViewChecked(): void {
    if (this.donutPending && this.donutCanvas?.nativeElement) {
      this.donutPending = false;
      this.buildDonutChart();
    }
  }

  private buildForms(): void {
    this.userForm = this.fb.group({
      name:        ['', [Validators.required, Validators.minLength(2)]],
      email:       ['', [Validators.required, Validators.email]],
      password:    ['', [Validators.minLength(6)]],
      companyName: ['', [Validators.required, Validators.minLength(2)]],
      sendEmail:   [false],
    });

    this.passwordForm = this.fb.group({
      currentPassword: ['', Validators.required],
      newPassword:     ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
    }, { validators: this.passwordMatchValidator });

    this.sectorForm = this.fb.group({
      name:        ['', Validators.required],
      description: ['', Validators.required],
      icon:        ['🏭'],
      color:       ['#e8f5e9'],
      unitLabel:   ['unité(s)'],
      scopes: this.fb.group({
        scope1: this.fb.group({
          label: ['S1 - Emissions directes'],
          title: ['Emissions directes'],
          description: ['Emissions directes (combustion)'],
          formula: [''],
          unit: ['tCO2e'],
        }),
        scope2: this.fb.group({
          label: ['S2 - Energie achetée'],
          title: ["Emissions indirectes liées à l'énergie"],
          description: [''],
          formula: [''],
          unit: ['tCO2e'],
        }),
        scope3: this.fb.group({
          label: ['S3 - Autres émissions indirectes'],
          title: ['Autres émissions indirectes'],
          description: [''],
          formula: [''],
          unit: ['tCO2e'],
        }),
      }),
    });

    this.formulaForm  = this.fb.group({ formula: ['', Validators.required] });
    this.variableForm = this.fb.group({
      key:         ['', Validators.required],
      description: ['', Validators.required],
    });

    this.equipmentForm = this.fb.group({
      name:         ['', Validators.required],
      manufacturer: ['', Validators.required],
      family:       [''],
      category:     ['', Validators.required],
    });

    // Initialisation du specsGroup (sera reconstruit à chaque ouverture de modal)
    this.specsGroup = this.fb.group({
      customSpecs: this.fb.array([]),
    });
  }

  private passwordMatchValidator(g: FormGroup) {
    const np = g.get('newPassword')?.value;
    const cp = g.get('confirmPassword')?.value;
    return np === cp ? null : { mismatch: true };
  }

  // ================================================================
  // COMPUTED PROPERTIES
  // ================================================================
  get userCount(): number {
    return this.users.filter(u => u.role !== 'ADMIN').length;
  }
  get companyCount(): number {
    return new Set(
      this.users.filter(u => u.role !== 'ADMIN')
                .map(u => u.companyName)
                .filter(Boolean)
    ).size;
  }
  get filteredUsers(): User[] {
    const term = this.searchTerm.trim().toLowerCase();
    const nonAdmins = this.users.filter(u => u.role !== 'ADMIN');
    if (!term) return nonAdmins;
    return nonAdmins.filter(u =>
      (u.name         || '').toLowerCase().includes(term) ||
      (u.emailContact || '').toLowerCase().includes(term) ||
      (u.companyName  || '').toLowerCase().includes(term)
    );
  }

  getInitials(name: string): string {
    return (name || 'U').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }
  getAvatarColor(role: string): string {
    return role === 'ADMIN' ? '#e0f2e8' : '#e6f1fb';
  }

  getMedalIcon(rank: number): string {
    return rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '#' + rank;
  }
  getBarWidth(calc: number): number {
    const max = this.sectorRanking.length
      ? Math.max(...this.sectorRanking.map(s => s.totalCalculations))
      : 1;
    return max > 0 ? Math.round((calc / max) * 100) : 0;
  }
  getScopePct(val: number): number {
    const tot = this.scope1Total + this.scope2Total + this.scope3Total;
    return tot > 0 ? Math.round((val / tot) * 100) : 0;
  }

  toggleSectorExpand(id: number): void {
    this.expandedSectors.has(id)
      ? this.expandedSectors.delete(id)
      : this.expandedSectors.add(id);
  }
  isSectorExpanded(id: number): boolean { return this.expandedSectors.has(id); }
  getActiveScopeIndex(id: number): number { return this.activeScopeIndex.get(id) ?? 0; }
  setActiveScope(id: number, index: number): void { this.activeScopeIndex.set(id, index); }

  // ================================================================
  // NAVIGATION
  // ================================================================
  setMenu(menu: 'users' | 'sectors' | 'analytics' | 'profile'): void {
    this.activeMenu     = menu;
    this.errorMessage   = '';
    this.successMessage = '';
    this.searchTerm     = '';
    if (menu === 'analytics') this.loadAnalytics();
  }
  logout(): void { this.authService.logout(); }

  // ================================================================
  // AUTH HEADER
  // ================================================================
  private getAuthHeaders(): HttpHeaders {
    let token =
      localStorage.getItem('token')        ||
      localStorage.getItem('jwt')          ||
      localStorage.getItem('access_token') ||
      localStorage.getItem('authToken')    || '';

    if (!token) {
      try {
        const userStr = localStorage.getItem('user');
        if (userStr) {
          const u = JSON.parse(userStr);
          token = u.token || u.jwt || u.accessToken || u.access_token || '';
        }
      } catch { /* ignore */ }
    }
    return token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();
  }

  private fetchWithTimeout<T>(url: string, timeoutMs = 8000): Promise<T | null> {
    const headers = this.getAuthHeaders();
    return new Promise(resolve => {
      const timer = setTimeout(() => {
        console.warn(`[Analytics] Timeout: ${url}`);
        resolve(null);
      }, timeoutMs);
      this.http.get<T>(url, { headers }).toPromise()
        .then(data => { clearTimeout(timer); resolve(data ?? null); })
        .catch(err => { clearTimeout(timer); resolve(null); });
    });
  }

  // ================================================================
  // LOAD DATA
  // ================================================================
  async loadUsers(): Promise<void> {
    this.isLoading = true;
    try {
      this.users      = await this.userService.getAll();
      this.totalUsers = this.userCount;
    } catch (err) {
      console.error('Erreur loadUsers', err);
      this.showError('Erreur lors du chargement des utilisateurs');
    } finally {
      this.isLoading = false;
    }
  }

  async loadSectors(): Promise<void> {
    this.sectorsLoading = true;
    try {
      this.sectors = await this.sectorService.getAll();
    } catch (err) {
      console.error('Erreur loadSectors', err);
      this.showError('Erreur lors du chargement des secteurs');
    } finally {
      this.sectorsLoading = false;
    }
  }

  async loadAnalytics(): Promise<void> {
    this.analyticsLoading  = true;
    this.totalCalculations = 0;
    this.totalCO2          = 0;
    this.averageCO2        = 0;
    this.totalUsers        = this.userCount;
    this.sectorRanking     = [];
    this.scope1Total       = 0;
    this.scope2Total       = 0;
    this.scope3Total       = 0;

    if (this.donutChart) { this.donutChart.destroy(); this.donutChart = null; }
    this.cdr.detectChanges();

    try {
      const [ov, sectors, sc] = await Promise.all([
        this.fetchWithTimeout<any>(`${this.API}/api/admin/analytics/overview`),
        this.fetchWithTimeout<any[]>(`${this.API}/api/admin/analytics/sectors`),
        this.fetchWithTimeout<any>(`${this.API}/api/admin/analytics/scopes`),
      ]);
      if (ov) {
        this.totalCalculations = ov.totalCalculations ?? ov.calculationCount ?? 0;
        this.totalCO2          = ov.totalCO2          ?? ov.totalEmissions   ?? 0;
        this.averageCO2        = ov.averageCO2        ?? 0;
        this.totalUsers        = ov.totalUsers        ?? ov.userCount        ?? this.userCount;
      }
      if (Array.isArray(sectors) && sectors.length > 0) {
        this.sectorRanking = sectors
          .sort((a: any, b: any) => b.totalCalculations - a.totalCalculations)
          .map((s: any, i: number) => ({ ...s, rank: i + 1 }));
      }
      if (sc) {
        this.scope1Total = sc.scope1Total ?? sc.scope1 ?? 0;
        this.scope2Total = sc.scope2Total ?? sc.scope2 ?? 0;
        this.scope3Total = sc.scope3Total ?? sc.scope3 ?? 0;
      }
    } catch (err) {
      console.error('[Analytics] Erreur:', err);
    } finally {
      this.analyticsLoading = false;
      this.cdr.detectChanges();
      setTimeout(() => {
        this.donutPending = true;
        this.cdr.detectChanges();
        setTimeout(() => this.buildDonutChart(), 50);
      }, 100);
    }
  }

  // ================================================================
  // DONUT CHART
  // ================================================================
  private buildDonutChart(): void {
    if (!this.donutCanvas?.nativeElement) { this.donutPending = true; return; }
    const canvas = this.donutCanvas.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const values = [this.scope1Total, this.scope2Total, this.scope3Total];
    const total  = values.reduce((a, b) => a + b, 0);
    if (total === 0) return;

    const container = canvas.parentElement;
    if (container) {
      const width = Math.min(container.clientWidth, 250);
      canvas.width  = width; canvas.height = width;
      canvas.style.width = `${width}px`; canvas.style.height = `${width}px`;
    }
    if (this.donutChart) { this.donutChart.destroy(); this.donutChart = null; }

    this.donutChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Scope 1', 'Scope 2', 'Scope 3'],
        datasets: [{
          data: values,
          backgroundColor: ['#f59e0b', '#3b82f6', '#8b5cf6'],
          borderWidth: 0,
          hoverOffset: 8,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { position: 'bottom', labels: { font: { size: 11 } } },
          tooltip: {
            callbacks: {
              label: (item) => {
                const value = item.raw as number;
                const pct   = total > 0 ? ((value / total) * 100).toFixed(1) : '0';
                return `${item.label}: ${value.toFixed(0)} kgCO₂e (${pct}%)`;
              },
            },
          },
        },
        cutout: '65%',
      },
    });
  }

  // ================================================================
  // USERS CRUD
  // ================================================================
  openAddUserModal(): void {
    this.editingUser = null;
    this.userForm.reset({ password: '', sendEmail: false });
    this.showUserModal = true;
  }

  openEditUserModal(user: User): void {
    this.editingUser = user;
    this.userForm.patchValue({
      name:        user.name,
      email:       user.emailContact,
      companyName: user.companyName,
      password:    '',
      sendEmail:   false,
    });
    this.showUserModal = true;
  }

  closeUserModal(): void {
    this.showUserModal = false;
    this.editingUser   = null;
    this.userForm.reset();
  }

  async submitUserForm(): Promise<void> {
    if (this.userForm.invalid) { this.userForm.markAllAsTouched(); return; }
    this.isLoading = true;
    const v = this.userForm.value;
    try {
      if (this.editingUser) {
        const payload: any = {
          name:         v.name,
          emailContact: v.email,
          companyName:  v.companyName,
          sendEmail:    v.sendEmail ?? false,
        };
        if (v.password && v.password.trim()) {
          payload.password = v.password;
        }
        await this.userService.update(this.editingUser.id, payload);
        this.showSuccess(
          v.sendEmail && v.password
            ? 'Utilisateur modifié et email envoyé avec succès'
            : 'Utilisateur modifié avec succès'
        );
      } else {
        await this.userService.create({
          name:        v.name,
          email:       v.email,
          password:    v.password,
          companyName: v.companyName,
        });
        this.showSuccess('Utilisateur créé avec succès');
      }
      await this.loadUsers();
      this.closeUserModal();
    } catch (err: any) {
      console.error(err);
      this.showError(this.editingUser
        ? 'Erreur lors de la modification'
        : 'Erreur lors de la création');
    } finally {
      this.isLoading = false;
    }
  }

  openDeleteUserModal(user: User): void {
    this.selectedUser        = user;
    this.showDeleteUserModal = true;
  }
  closeDeleteUserModal(): void {
    this.showDeleteUserModal = false;
    this.selectedUser        = null;
  }
  async confirmDeleteUser(): Promise<void> {
    if (!this.selectedUser) return;
    this.isLoading = true;
    try {
      await this.userService.delete(this.selectedUser.id);
      this.showSuccess('Utilisateur supprimé');
      await this.loadUsers();
      this.closeDeleteUserModal();
    } catch (err: any) {
      console.error(err);
      this.showError('Erreur lors de la suppression');
    } finally {
      this.isLoading = false;
    }
  }

  // ================================================================
  // SECTORS CRUD
  // ================================================================
  openAddSectorModal(): void {
    this.editingSector = null;
    this.sectorForm.reset({
      name: '',
      description: '',
      icon: '🏭',
      color: '#e8f5e9',
      unitLabel: 'unité(s)',
      scopes: {
        scope1: { label: 'S1 - Emissions directes', title: 'Emissions directes', description: 'Emissions directes (combustion)', formula: '', unit: 'tCO2e' },
        scope2: { label: 'S2 - Energie achetée', title: "Emissions indirectes liées à l'énergie", description: '', formula: '', unit: 'tCO2e' },
        scope3: { label: 'S3 - Autres émissions indirectes', title: 'Autres émissions indirectes', description: '', formula: '', unit: 'tCO2e' },
      }
    });
    this.showSectorModal = true;
  }

  openEditSectorModal(sector: Sector): void {
    this.editingSector = sector;
    this.sectorForm.patchValue({
      name: sector.name,
      description: sector.description,
      icon: sector.icon,
      color: sector.color,
      unitLabel: sector.unitLabel,
    });
    const scopes = sector.scopes || [];
    const scope1 = scopes.find(s => s.scopeNumber === 1) || { label: '', title: '', description: '', formula: '', unit: '' };
    const scope2 = scopes.find(s => s.scopeNumber === 2) || { label: '', title: '', description: '', formula: '', unit: '' };
    const scope3 = scopes.find(s => s.scopeNumber === 3) || { label: '', title: '', description: '', formula: '', unit: '' };
    this.sectorForm.patchValue({
      scopes: {
        scope1: { label: scope1.label, title: scope1.title, description: scope1.description, formula: scope1.formula, unit: scope1.unit },
        scope2: { label: scope2.label, title: scope2.title, description: scope2.description, formula: scope2.formula, unit: scope2.unit },
        scope3: { label: scope3.label, title: scope3.title, description: scope3.description, formula: scope3.formula, unit: scope3.unit },
      }
    });
    this.showSectorModal = true;
  }

  closeSectorModal(): void {
    this.showSectorModal = false;
    this.editingSector = null;
    this.sectorForm.reset();
  }

  async saveSector(): Promise<void> {
    if (this.sectorForm.invalid) { this.sectorForm.markAllAsTouched(); return; }
    this.isLoading = true;
    const v = this.sectorForm.value;
    const scopes = [
      { scopeNumber: 1, ...v.scopes.scope1 },
      { scopeNumber: 2, ...v.scopes.scope2 },
      { scopeNumber: 3, ...v.scopes.scope3 },
    ];

    if (this.editingSector) {
      const existingScopes = this.editingSector.scopes || [];
      scopes.forEach(sc => {
        const existing = existingScopes.find(s => s.scopeNumber === sc.scopeNumber);
        if (existing) {
          sc.variables = existing.variables || [];
        } else {
          sc.variables = [];
        }
      });
    } else {
      scopes.forEach(sc => sc.variables = []);
    }

    const payload = {
      name: v.name,
      description: v.description,
      icon: v.icon || '🏭',
      color: v.color || '#e8f5e9',
      unitLabel: v.unitLabel || 'unité(s)',
      scopes: scopes,
    };

    try {
      if (this.editingSector?.id) {
        await this.sectorService.update(this.editingSector.id, payload);
        this.showSuccess('Secteur modifié avec succès');
      } else {
        await this.sectorService.create(payload);
        this.showSuccess('Secteur créé avec succès');
      }
      await this.loadSectors();
      this.closeSectorModal();
    } catch (e: any) {
      console.error(e);
      this.showError(e?.error?.message || 'Erreur lors de la sauvegarde du secteur');
    } finally {
      this.isLoading = false;
    }
  }

  openDeleteSectorModal(sector: Sector): void {
    this.targetSector = sector; this.showDeleteSectorModal = true;
  }
  closeDeleteSectorModal(): void {
    this.showDeleteSectorModal = false; this.targetSector = null;
  }
  async confirmDeleteSector(): Promise<void> {
    if (!this.targetSector?.id) return;
    this.isLoading = true;
    try {
      await this.sectorService.delete(this.targetSector.id);
      this.showSuccess('Secteur supprimé');
      this.expandedSectors.delete(this.targetSector.id);
      await this.loadSectors();
      this.closeDeleteSectorModal();
    } catch (e: any) {
      console.error(e);
      this.showError(e?.error?.message || 'Erreur lors de la suppression');
    } finally {
      this.isLoading = false;
    }
  }

  // ================================================================
  // FORMULA
  // ================================================================
  openEditFormulaModal(sector: Sector, scope: Scope): void {
    this.currentSector = sector; this.currentScope = scope;
    this.formulaForm.patchValue({ formula: scope.formula || '' });
    this.showFormulaModal = true;
  }
  closeFormulaModal(): void {
    this.showFormulaModal = false; this.currentSector = null; this.currentScope = null;
    this.formulaForm.reset();
  }
  async saveFormula(): Promise<void> {
    if (!this.currentSector?.id || !this.currentScope) return;
    if (this.formulaForm.invalid) { this.formulaForm.markAllAsTouched(); return; }
    this.isLoading = true;
    try {
      await this.sectorService.updateScopeFormula(
        this.currentSector.id, this.currentScope.scopeNumber, this.formulaForm.value.formula
      );
      this.currentScope.formula = this.formulaForm.value.formula;
      this.showSuccess('Formule mise à jour avec succès');
      this.closeFormulaModal();
      await this.loadSectors();
    } catch (err: any) {
      console.error(err);
      this.showError(err?.error?.message || 'Erreur lors de la mise à jour de la formule');
    } finally {
      this.isLoading = false;
    }
  }

  // ================================================================
  // VARIABLE
  // ================================================================
  openAddVariableModal(sector: Sector, scope: Scope): void {
    this.currentSector = sector; this.currentScope = scope;
    this.variableForm.reset(); this.showVariableModal = true;
  }
  closeVariableModal(): void {
    this.showVariableModal = false; this.currentSector = null; this.currentScope = null;
    this.variableForm.reset();
  }
  async saveVariable(): Promise<void> {
    if (!this.currentSector?.id || !this.currentScope) return;
    if (this.variableForm.invalid) { this.variableForm.markAllAsTouched(); return; }
    const newVar: ScopeVariable = {
      key: this.variableForm.value.key.trim(),
      description: this.variableForm.value.description.trim(),
    };
    if (!this.currentScope.variables) this.currentScope.variables = [];
    this.currentScope.variables.push(newVar);
    this.isLoading = true;
    try {
      await this.sectorService.update(this.currentSector.id!, this.buildSectorPayload(this.currentSector));
      this.showSuccess('Variable ajoutée avec succès');
      this.closeVariableModal();
      await this.loadSectors();
    } catch (err: any) {
      console.error(err);
      this.showError(err?.error?.message || "Erreur lors de l'ajout de la variable");
    } finally {
      this.isLoading = false;
    }
  }
  async deleteVariable(sector: Sector, scope: Scope, index: number): Promise<void> {
    if (!confirm('Supprimer cette variable ?')) return;
    if (!scope.variables) return;
    scope.variables.splice(index, 1);
    this.isLoading = true;
    try {
      await this.sectorService.update(sector.id!, this.buildSectorPayload(sector));
      this.showSuccess('Variable supprimée');
      await this.loadSectors();
    } catch (err: any) {
      console.error(err);
      this.showError(err?.error?.message || 'Erreur lors de la suppression de la variable');
    } finally {
      this.isLoading = false;
    }
  }
  private buildSectorPayload(s: Sector): any {
    return {
      name: s.name, description: s.description, icon: s.icon, color: s.color, unitLabel: s.unitLabel,
      scopes: (s.scopes || []).map(sc => ({
        scopeNumber: sc.scopeNumber, label: sc.label, title: sc.title,
        description: sc.description, formula: sc.formula, unit: sc.unit,
        variables: sc.variables || [],
      })),
    };
  }

  // ================================================================
  // SPEC FIELDS
  // ================================================================
  getSpecFields(sectorId: number) {
    return SECTOR_SPEC_TEMPLATES[sectorId] || [];
  }

  buildSpecsGroup(sectorId: number, existingSpecs: EquipmentSpec[] = []) {
    const fields = this.getSpecFields(sectorId);
    const groupConfig: any = {};

    fields.forEach(f => {
      const spec = existingSpecs.find(s => s.key === f.key);
      groupConfig[f.key] = [spec ? spec.value : ''];
    });

    const templateKeys = new Set(fields.map(f => f.key));
    const customSpecs = existingSpecs.filter(s => !templateKeys.has(s.key));

    const customArray = this.fb.array(
      customSpecs.map(s => this.fb.group({
        key: [s.key, Validators.required],
        value: [s.value, Validators.required],
      }))
    );
    groupConfig.customSpecs = customArray;

    this.specsGroup = this.fb.group(groupConfig);
  }

  addCustomSpec(): void {
    const array = this.specsGroup.get('customSpecs') as FormArray;
    array.push(this.fb.group({
      key: ['', Validators.required],
      value: ['', Validators.required],
    }));
  }

  removeCustomSpec(index: number): void {
    const array = this.specsGroup.get('customSpecs') as FormArray;
    array.removeAt(index);
  }

  // ================================================================
  // EQUIPMENT CRUD (AMÉLIORÉ)
  // ================================================================
  openAddEquipmentModal(sector: Sector): void {
    this.currentEquipmentSector = sector;
    this.editingEquipment = null;
    this.equipmentForm.reset({ name: '', manufacturer: '', family: '', category: '' });
    this.buildSpecsGroup(sector.id!, []);
    this.showEquipmentModal = true;
  }

  openEditEquipmentModal(sector: Sector, equipment: Equipment): void {
    this.currentEquipmentSector = sector;
    this.editingEquipment = equipment;
    this.equipmentForm.patchValue({
      name: equipment.name,
      manufacturer: equipment.manufacturer,
      family: equipment.family || '',
      category: equipment.category,
    });
    this.buildSpecsGroup(sector.id!, equipment.specs || []);
    this.showEquipmentModal = true;
  }

  closeEquipmentModal(): void {
    this.showEquipmentModal = false;
    this.currentEquipmentSector = null;
    this.editingEquipment = null;
    this.equipmentForm.reset();
  }

  async saveEquipment(): Promise<void> {
    if (!this.currentEquipmentSector?.id) return;
    if (this.equipmentForm.invalid) {
      this.equipmentForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    const v = this.equipmentForm.value;
    const specsValues = this.specsGroup.value;

    // 1. Champs prédéfinis
    const fields = this.getSpecFields(this.currentEquipmentSector.id);
    const predefinedSpecs: EquipmentSpec[] = fields
      .filter(f => specsValues[f.key] && specsValues[f.key].trim() !== '')
      .map(f => ({
        key: f.key,
        label: f.label,
        value: specsValues[f.key],
        icon: '',
      }));

    // 2. Spécifications personnalisées
    const customSpecs: EquipmentSpec[] = (specsValues.customSpecs || [])
      .filter((cs: any) => cs.key && cs.key.trim() !== '' && cs.value && cs.value.trim() !== '')
      .map((cs: any) => ({
        key: cs.key,
        label: cs.key,
        value: cs.value,
        icon: '',
      }));

    const allSpecs = [...predefinedSpecs, ...customSpecs];

    const payload = {
      name: v.name,
      manufacturer: v.manufacturer,
      family: v.family || '',
      category: v.category,
      subcategory: '',
      approxNote: '',
      specs: allSpecs,
      presetValues: this.editingEquipment?.presetValues || {},
    };

    try {
      if (this.editingEquipment?.id) {
        await this.sectorService.updateEquipment(
          this.currentEquipmentSector.id,
          this.editingEquipment.id,
          payload
        );
        this.showSuccess('Modèle modifié avec succès');
      } else {
        await this.sectorService.addEquipment(this.currentEquipmentSector.id, payload);
        this.showSuccess('Modèle ajouté avec succès');
      }
      await this.loadSectors();
      this.closeEquipmentModal();
    } catch (err: any) {
      console.error(err);
      this.showError(err?.error?.message || "Erreur lors de l'enregistrement du modèle");
    } finally {
      this.isLoading = false;
    }
  }

  confirmDeleteEquipment(sector: Sector, equipment: Equipment): void {
    this.sectorForEquipmentDelete = sector;
    this.equipmentToDelete        = equipment;
    this.showDeleteEquipmentModal = true;
  }

  async executeDeleteEquipment(): Promise<void> {
    if (!this.sectorForEquipmentDelete?.id || !this.equipmentToDelete?.id) return;
    this.isLoading = true;
    try {
      await this.sectorService.deleteEquipment(this.sectorForEquipmentDelete.id, this.equipmentToDelete.id);
      this.showSuccess('Modèle supprimé avec succès');
      this.showDeleteEquipmentModal = false;
      this.equipmentToDelete        = null;
      this.sectorForEquipmentDelete = null;
      await this.loadSectors();
    } catch (err: any) {
      console.error(err);
      this.showError(err?.error?.message || 'Erreur lors de la suppression du modèle');
    } finally {
      this.isLoading = false;
    }
  }

  // ================================================================
  // VIEW EQUIPMENT
  // ================================================================
  openViewEquipmentModal(equipment: Equipment, sector: Sector): void {
    this.viewEquipment = equipment;
    this.viewSector = sector;
    this.showViewEquipmentModal = true;
  }

  closeViewEquipmentModal(): void {
    this.showViewEquipmentModal = false;
    this.viewEquipment = null;
    this.viewSector = null;
  }

  editFromView(): void {
    const sector = this.viewSector;
    const eq = this.viewEquipment;
    this.closeViewEquipmentModal();
    if (sector && eq) {
      this.openEditEquipmentModal(sector, eq);
    }
  }

  deleteFromView(): void {
    const sector = this.viewSector;
    const eq = this.viewEquipment;
    this.closeViewEquipmentModal();
    if (sector && eq) {
      this.confirmDeleteEquipment(sector, eq);
    }
  }

  // ================================================================
  // PROFIL ADMIN — CHANGEMENT MOT DE PASSE
  // ================================================================
  async changeAdminPassword(): Promise<void> {
    if (this.passwordForm.invalid) { this.passwordForm.markAllAsTouched(); return; }
    this.passwordChangeLoading = true;
    const { currentPassword, newPassword } = this.passwordForm.value;
    try {
      await this.http.post(
        `${this.API}/api/users/request-password-change`,
        { currentPassword, newPassword },
        { headers: this.getAuthHeaders() }
      ).toPromise();
      this.showSuccess('Mot de passe changé avec succès');
      this.showPasswordForm = false;
      this.passwordForm.reset();
    } catch (err: any) {
      console.error(err);
      this.showError(err?.error?.message || 'Erreur lors du changement de mot de passe');
    } finally {
      this.passwordChangeLoading = false;
    }
  }

  // ================================================================
  // HELPERS
  // ================================================================
  private showSuccess(msg: string): void {
    this.successMessage = msg;
    this.toast.success(msg);
    setTimeout(() => { this.successMessage = ''; }, 4000);
  }
  private showError(msg: string): void {
    this.errorMessage = msg;
    this.toast.error(msg);
    setTimeout(() => { this.errorMessage = ''; }, 6000);
  }
}