import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

interface SectorStat {
  sectorName: string;
  count: number;
  totalEmissions: number;
  scope1: number;
  scope2: number;
  scope3: number;
  percentFreq: number;      // pourcentage par rapport au max pour la barre
  percentEmissions: number; // pourcentage par rapport au max pour la barre
}

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './analytics.component.html',
  styleUrls: ['./analytics.component.scss']
})
export class AnalyticsComponent implements OnInit {
  @Input() historyCalcs: any[] = []; // reçu du parent (dashboard)

  loading = true;
  totalCalculs = 0;
  totalEmissions = 0;
  moyenneParCalcul = 0;

  classementFrequence: SectorStat[] = [];
  classementEmissions: SectorStat[] = [];
  topSector: SectorStat | null = null;

  // Pour le donut
  scope1Dash = '';
  scope2Dash = '';
  scope3Dash = '';

  constructor(private router: Router) {}

  ngOnInit(): void {
    this.loadData();
  }

  ngOnChanges(): void {
    this.loadData();
  }

  loadData(): void {
    if (!this.historyCalcs || this.historyCalcs.length === 0) {
      this.loading = false;
      this.totalCalculs = 0;
      this.totalEmissions = 0;
      this.classementFrequence = [];
      this.classementEmissions = [];
      this.topSector = null;
      return;
    }

    // Agrégation par secteur
    const sectorMap = new Map<string, SectorStat>();

    for (const calc of this.historyCalcs) {
      const sector = calc.sectorName;
      const total = calc.total || 0;
      const scope1 = calc.scope1 || 0;
      const scope2 = calc.scope2 || 0;
      const scope3 = calc.scope3 || 0;

      if (!sectorMap.has(sector)) {
        sectorMap.set(sector, {
          sectorName: sector,
          count: 0,
          totalEmissions: 0,
          scope1: 0,
          scope2: 0,
          scope3: 0,
          percentFreq: 0,
          percentEmissions: 0
        });
      }
      const stat = sectorMap.get(sector)!;
      stat.count++;
      stat.totalEmissions += total;
      stat.scope1 += scope1;
      stat.scope2 += scope2;
      stat.scope3 += scope3;
    }

    // Calcul des totaux globaux
    this.totalCalculs = this.historyCalcs.length;
    this.totalEmissions = Array.from(sectorMap.values()).reduce((sum, s) => sum + s.totalEmissions, 0);
    this.moyenneParCalcul = this.totalCalculs > 0 ? this.totalEmissions / this.totalCalculs : 0;

    // Convertir en tableau
    let sectors = Array.from(sectorMap.values());

    // Trier par fréquence (décroissant)
    const sortedByFreq = [...sectors].sort((a, b) => b.count - a.count);
    const maxFreq = sortedByFreq.length > 0 ? sortedByFreq[0].count : 1;
    for (const s of sortedByFreq) {
      s.percentFreq = (s.count / maxFreq) * 100;
    }
    this.classementFrequence = sortedByFreq;

    // Trier par émissions totales (décroissant)
    const sortedByEmissions = [...sectors].sort((a, b) => b.totalEmissions - a.totalEmissions);
    const maxEmissions = sortedByEmissions.length > 0 ? sortedByEmissions[0].totalEmissions : 1;
    for (const s of sortedByEmissions) {
      s.percentEmissions = (s.totalEmissions / maxEmissions) * 100;
    }
    this.classementEmissions = sortedByEmissions;

    // Sélectionner le secteur le plus émetteur pour le donut
    if (sortedByEmissions.length > 0) {
      this.topSector = sortedByEmissions[0];
      this.updateDonutDash();
    } else {
      this.topSector = null;
    }

    this.loading = false;
  }

  updateDonutDash(): void {
    if (!this.topSector) return;
    const total = this.topSector.totalEmissions;
    if (total === 0) {
      this.scope1Dash = this.scope2Dash = this.scope3Dash = '';
      return;
    }
    const circumference = 2 * Math.PI * 15.915; // environ 100
    const s1 = (this.topSector.scope1 / total) * circumference;
    const s2 = (this.topSector.scope2 / total) * circumference;
    const s3 = (this.topSector.scope3 / total) * circumference;

    this.scope1Dash = `${s1} ${circumference}`;
    this.scope2Dash = `${s2} ${circumference}`;
    this.scope3Dash = `${s3} ${circumference}`;
  }

  getSectorIcon(sectorName: string): string {
    const icons: Record<string, string> = {
      'Aéronautique': '✈️',
      'Transport': '🚚',
      'Santé': '🏥',
      'Industrie': '🏭',
      'Bâtiment': '🏗️',
      'Agriculture': '🌾',
      'Énergie': '⚡',
      'Numérique': '💻'
    };
    return icons[sectorName] || '📊';
  }

  goToCalculator(): void {
    this.router.navigate(['/dashboard'], { queryParams: { view: 'welcome' } });
  }

  trackBySector(index: number, stat: SectorStat): string {
    return stat.sectorName;
  }
}