// propos.component.ts
import { Component, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-propos',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './propos.html',
  styleUrls: ['./propos.scss']
})
export class ProposComponent implements AfterViewInit {
  

  constructor(private router: Router) {}

  ngAfterViewInit(): void {
    this.animateNumbers();
  }

  /**
   * Animation des compteurs de statistiques
   */
  animateNumbers(): void {
    const statNumbers = document.querySelectorAll('.stat-number');
    statNumbers.forEach(el => {
      const target = parseInt(el.getAttribute('data-count') || '0', 10);
      let current = 0;
      const increment = target / 50;
      const updateNumber = () => {
        current += increment;
        if (current < target) {
          el.textContent = Math.floor(current).toLocaleString();
          requestAnimationFrame(updateNumber);
        } else {
          el.textContent = target.toLocaleString();
        }
      };
      updateNumber();
    });
  }

  navigateToRegister(): void {
    this.router.navigate(['/register']);
  }

  navigateToLogin(): void {
    this.router.navigate(['/login']);
  }

  navigateToContact(): void {
    alert('Formulaire de contact bientôt disponible.');
  }
}