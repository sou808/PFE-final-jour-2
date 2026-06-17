// features.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-features',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './features.component.html',
  styleUrls: ['./features.component.scss']
})
export class FeaturesComponent {
  constructor(private router: Router) {}

  scrollToDemo(): void {
    const el = document.getElementById('demo-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  navigateToRegister(): void {
    this.router.navigate(['/register']);
  }

  navigateToContact(): void {
    alert('Formulaire de contact bientôt disponible.');
  }
}