// home.component.ts
import { Component, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import Chart from 'chart.js/auto';

interface Feature {
  icon: string;
  title: string;
  desc: string;
  tag: string;
  highlight?: boolean;
}

interface Testimonial {
  name: string;
  role: string;
  text: string;
  rating: number;
  featured?: boolean;
}

interface ScopeData {
  scope1: number;
  scope2: number;
  scope3: number;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit, AfterViewInit, OnDestroy {
  
  private chart: Chart | null = null;
  private animationFrameId: number | null = null;
  private animationStartTime: number = 0;
  showWelcome: boolean = true;

  scopeData: ScopeData = {
    scope1: 24.8,
    scope2: 12.3,
    scope3: 41.6
  };
  
  totalEmissions: number = 78.7;
  reductionTrend: number = 12;
  
  private monthlyData: number[] = [92, 88, 85, 82, 79, 78.7];
  private months: string[] = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin'];
  
  get reductionPercentage(): number {
    const startValue = this.monthlyData[0];
    const endValue = this.monthlyData[this.monthlyData.length - 1];
    return Math.round(((startValue - endValue) / startValue) * 100);
  }
  
  features: Feature[] = [
    {
      icon: '🎯',
      title: 'Analyse Scope 1, 2 & 3',
      desc: 'Calcul selon les facteurs d\'émission ADEME 2026 et GHG Protocol',
      tag: 'GHG Protocol'
    },
    {
      icon: '🧠',
      title: 'Recommandations IA',
      desc: 'Conseils personnalisés pour optimiser votre réduction',
      tag: 'IA Avancée',
      highlight: true
    },
    {
      icon: '📈',
      title: 'Analyses',
      desc: 'Dashboard interactif avec historique, tendances et alertes de dépassement',
      tag: 'Live'
    },
    {
      icon: '📄',
      title: 'PDF',
      desc: 'Export PDF professionnel conforme aux réglementations européennes et ISO 14064',
      tag: 'ISO 14064'
    },
    {
      icon: '🔒',
      title: 'Données Sécurisées',
      desc: 'Confidentialité des données',
      tag: 'Sécurisé'
    },
    {
      icon: '⚡',
      title: 'Multi-secteurs',
      desc: 'Adapté à l\'aéronautique, transport, santé, industrie et plus encore',
      tag: 'Personnalisable'
    }
  ];
  
  testimonials: Testimonial[] = [
    {
      name: 'Iheb',
      role: 'Responsable ESG · GreenTech',
      text: 'EcoPulse nous a permis de calculer nos sources d\'émissions et de réduire notre empreinte carbone de 28 % en un an grâce aux recommandations IA.',
      rating: 5
    },
    {
      name: 'Toumadher Ben Attia',
      role: 'CEO · AeroVision',
      text: 'Une plateforme intuitive et moderne. Les rapports CSRD nous ont fait gagner énormément de temps lors de nos audits.',
      rating: 5,
      featured: true
    },
    {
      name: 'Amen Meddeb',
      role: 'Consultant RSE · NovaGroup',
      text: 'Le dashboard carbone nous aide à suivre nos KPI avec précision. L\'analyse par zone (verte/jaune/rouge) est particulièrement claire.',
      rating: 5
    }
  ];
  
  constructor(private router: Router) {}
  
  ngOnInit(): void {
    setTimeout(() => {
      this.showWelcome = false;
    }, 3000);
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.initChart();
    }, 100);
  }
  
  ngOnDestroy(): void {
    if (this.chart) {
      this.chart.destroy();
      this.chart = null;
    }
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }
  
  private initChart(): void {
    const canvas = document.getElementById('emissionChart') as HTMLCanvasElement;
    if (!canvas) {
      console.warn('Canvas element not found');
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const gradient = ctx.createLinearGradient(0, 0, 0, 200);
    gradient.addColorStop(0, 'rgba(16, 185, 129, 0.3)');
    gradient.addColorStop(1, 'rgba(16, 185, 129, 0)');
    this.chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: this.months,
        datasets: [{
          data: this.monthlyData,
          borderColor: '#10b981',
          backgroundColor: gradient,
          borderWidth: 2.5,
          pointRadius: 0,
          pointHoverRadius: 6,
          pointHoverBackgroundColor: '#10b981',
          pointHoverBorderColor: '#ffffff',
          pointHoverBorderWidth: 2,
          tension: 0.3,
          fill: true
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#1f2937',
            titleColor: '#9ca3af',
            bodyColor: '#f3f4f6',
            bodyFont: { size: 12 },
            padding: 10,
            cornerRadius: 8,
            displayColors: false,
            callbacks: { label: (ctx) => `${ctx.parsed.y} tCO₂e` }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#6b7280', font: { size: 11 } }, border: { display: false } },
          y: { grid: { color: '#e5e7eb' }, ticks: { color: '#6b7280', font: { size: 11 }, callback: (v) => `${v}t` }, border: { display: false } }
        },
        interaction: { intersect: false, mode: 'index' }
      }
    });
  }
  
  navigateToRegister(): void {
    this.router.navigate(['/register']).catch(error => console.error('Navigation error:', error));
  }
  
  // ✅ Supprimé navigateToFeatures() et navigateToAbout() car plus utilisés (remplacés par routerLink)
  watchDemo(): void {
    console.log('Démo demandée');
  }
}