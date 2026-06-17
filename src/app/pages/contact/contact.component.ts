import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, HttpClientModule],
  template: `
    <nav class="navbar">
      <div class="nav-container">
        <a routerLink="/" class="logo"><span class="logo-icon">🌿</span><span class="logo-text">Eco<span>Pulse</span></span></a>
        <div class="nav-links">
          <a routerLink="/features">Fonctionnalités</a>
          <a routerLink="/propos">À propos</a>
          <a routerLink="/contact">Contact</a>
        </div>
        <div class="nav-buttons">
          <button class="btn-outline" (click)="navigateToRegister()">Connexion</button>
          <button class="btn-primary" (click)="navigateToRegister()">Commencer</button>
        </div>
      </div>
    </nav>

    <main>
      <section class="contact-hero">
        <div class="hero-bg"></div>
        <div class="hero-container">
          <div class="hero-content">
            <div class="hero-badge"><span class="badge-dot"></span>Contactez-nous</div>
            <h1>Une question ? <span class="gradient-text">Écrivons‑nous</span></h1>
            <p class="hero-description">Notre équipe vous répond dans les plus brefs délais.</p>
          </div>

        </div>
        <div class="wave-bottom"><svg viewBox="0 0 1440 80" preserveAspectRatio="none"><path d="M0,40 C360,80 1080,0 1440,40 L1440,80 L0,80 Z" fill="white"/></svg></div>
      </section>

      <section class="contact-form-section">
        <div class="section-container">
          <div class="form-card">
            <div class="form-header"><div class="form-icon">✉️</div><h2>Envoyez-nous un message</h2><p>Nous reviendrons vers vous rapidement</p></div>
            <form [formGroup]="contactForm" (ngSubmit)="onSubmit()" class="contact-form">
              <div class="form-row">
                <div class="form-group"><label>Nom complet <span class="required">*</span></label><input formControlName="name" placeholder="souhajemai"><div class="error-message" *ngIf="contactForm.get('name')?.invalid && contactForm.get('name')?.touched">Requis</div></div>
                <div class="form-group"><label>Email <span class="required">*</span></label><input type="email" formControlName="email" placeholder="souha@ecopulse.com"><div class="error-message" *ngIf="contactForm.get('email')?.invalid && contactForm.get('email')?.touched">Email valide requis</div></div>
              </div>
              <div class="form-row">
                <div class="form-group"><label>Téléphone</label><input formControlName="phone" placeholder="+72875987"></div>
                <div class="form-group"><label>Sujet <span class="required">*</span></label><select formControlName="subject"><option value="">-- Sélectionnez --</option><option>Question générale</option><option>Support technique</option><option>Devis / Commercial</option><option>Partenariat</option></select><div class="error-message" *ngIf="contactForm.get('subject')?.invalid && contactForm.get('subject')?.touched">Requis</div></div>
              </div>
              <div class="form-group full-width"><label>Message <span class="required">*</span></label><textarea formControlName="message" rows="5" placeholder="Décrivez votre demande..."></textarea><div class="error-message" *ngIf="contactForm.get('message')?.invalid && contactForm.get('message')?.touched">Requis</div></div>
              <div class="form-footer"><button type="submit" class="btn-primary btn-large" [disabled]="isSubmitting">{{ isSubmitting ? 'Envoi...' : 'Envoyer' }}<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg></button></div>
              <div class="contact-email-info"><span class="email-icon">📧</span><span>Vous pouvez également nous écrire à :</span><strong>contact@ecopulse.com</strong></div>
              <div class="alert-success" *ngIf="successMessage">✅ {{ successMessage }}</div>
              <div class="alert-error" *ngIf="errorMessage">❌ {{ errorMessage }}</div>
            </form>
          </div>
        </div>
      </section>
    </main>

    <footer class="footer">
      <div class="footer-container">
        <div class="footer-brand"><div class="footer-logo">🌿 EcoPulse</div><p>Piloter l'empreinte carbone intelligemment.</p><div class="footer-certs"><span>ISO 14064</span><span>GHG Protocol</span><span>ADEME</span></div></div>
        <div class="footer-links">
          <div class="footer-col"><h4>Produit</h4><a routerLink="/features">Fonctionnalités</a><a href="#">Tarifs</a><a href="#">API</a></div>
          <div class="footer-col"><h4>Ressources</h4><a routerLink="/propos">À propos</a><a routerLink="/contact">Contact</a><a href="#">Blog</a></div>
          <div class="footer-col"><h4>Légal</h4><a href="#">Mentions légales</a><a href="#">Confidentialité</a><a href="#">RGPD</a></div>
        </div>
      </div>
      <div class="footer-bottom"><p>© 2026 EcoPulse — X&V Electronics · Fait avec 💚 pour la planète</p></div>
    </footer>
  `,
  styles: [`
    :host { --primary: #2ecc71; --primary-dark: #27ae60; --primary-light: #58d68d; --primary-bg: #eafaf1; --gray-50: #f9fafb; --gray-100: #f3f4f6; --gray-200: #e5e7eb; --gray-300: #d1d5db; --gray-400: #9ca3af; --gray-500: #6b7280; --gray-600: #4b5563; --gray-700: #374151; --gray-800: #1f2937; --gray-900: #111827; --shadow-sm: 0 1px 2px 0 rgba(0,0,0,0.05); --shadow-md: 0 4px 6px -1px rgba(0,0,0,0.1); --shadow-lg: 0 10px 15px -3px rgba(0,0,0,0.1); --shadow-xl: 0 20px 25px -5px rgba(0,0,0,0.1); --radius-sm: 0.375rem; --radius-md: 0.5rem; --radius-lg: 0.75rem; --radius-xl: 1rem; --radius-2xl: 1.5rem; --radius-full: 9999px; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    :host { display: block; font-family: 'Inter', sans-serif; background: #fff; color: var(--gray-800); }
    .navbar { position: fixed; top: 0; left: 0; right: 0; z-index: 1000; background: rgba(255,255,255,0.96); backdrop-filter: blur(16px); border-bottom: 1px solid var(--gray-200); }
    .nav-container { max-width: 1200px; margin: 0 auto; padding: 0.875rem 2rem; display: flex; align-items: center; justify-content: space-between; }
    .logo { display: flex; align-items: center; gap: 0.5rem; text-decoration: none; }
    .logo-icon { font-size: 1.6rem; }
    .logo-text { font-size: 1.4rem; font-weight: 800; color: var(--gray-900); letter-spacing: -0.02em; }
    .logo-text span { color: var(--primary); }
    .nav-links { display: flex; gap: 2rem; }
    .nav-links a { text-decoration: none; color: var(--gray-600); font-weight: 500; font-size: 0.9375rem; transition: color 0.2s; }
    .nav-links a:hover { color: var(--primary); }
    .nav-buttons { display: flex; gap: 0.75rem; }
    @media (max-width: 768px) { .nav-links { display: none; } .nav-container { padding: 0.875rem 1rem; } }
    .btn-primary { background: var(--primary); color: white; border: none; padding: 0.6rem 1.25rem; border-radius: var(--radius-full); font-weight: 700; font-size: 0.875rem; cursor: pointer; transition: all 0.25s; display: inline-flex; align-items: center; gap: 0.5rem; }
    .btn-primary:hover { background: var(--primary-dark); transform: translateY(-2px); box-shadow: 0 8px 20px rgba(46,204,113,0.35); }
    .btn-outline { background: transparent; border: 1.5px solid var(--gray-300); color: var(--gray-700); padding: 0.6rem 1.25rem; border-radius: var(--radius-full); font-weight: 600; font-size: 0.875rem; cursor: pointer; transition: all 0.25s; }
    .btn-outline:hover { border-color: var(--primary); color: var(--primary); background: var(--primary-bg); }
    .btn-large { padding: 0.875rem 1.75rem; font-size: 1rem; }
    .contact-hero { position: relative; padding: 7rem 2rem 0; background: linear-gradient(160deg, #0d1f14 0%, #0f2b1a 40%, #1a3f27 100%); overflow: hidden; }
    .hero-container { max-width: 1200px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr; gap: 4rem; align-items: center; padding-bottom: 4rem; }
    @media (max-width: 968px) { .hero-container { grid-template-columns: 1fr; gap: 2.5rem; } }
    .hero-badge { display: inline-flex; align-items: center; gap: 0.5rem; background: rgba(46,204,113,0.15); border: 1px solid rgba(46,204,113,0.3); padding: 0.4rem 1rem; border-radius: var(--radius-full); font-size: 0.75rem; font-weight: 700; color: var(--primary-light); letter-spacing: 0.06em; text-transform: uppercase; margin-bottom: 1.5rem; }
    .badge-dot { width: 6px; height: 6px; background: var(--primary-light); border-radius: 50%; animation: pulse 2s infinite; }
    .hero-content h1 { font-size: clamp(2rem,4vw,3.2rem); font-weight: 900; line-height: 1.15; color: white; letter-spacing: -0.03em; margin-bottom: 1.25rem; }
    .gradient-text { background: linear-gradient(135deg, var(--primary), #1a9e55); -webkit-background-clip: text; background-clip: text; color: transparent; }
    .hero-description { font-size: 1.0625rem; color: rgba(255,255,255,0.6); line-height: 1.65; max-width: 480px; margin-bottom: 2rem; }
    .hero-image { position: relative; display: flex; justify-content: center; align-items: center; min-height: 300px; }
    .floating-card { position: absolute; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.12); backdrop-filter: blur(12px); border-radius: var(--radius-xl); padding: 0.75rem 1.125rem; display: flex; align-items: center; gap: 0.75rem; animation: floatY 4s ease-in-out infinite; }
    .floating-card:first-child { top: 10%; left: 0; animation-delay: 0s; }
    .floating-card.card-2 { bottom: 15%; right: 0; animation-delay: 1.5s; }
    .floating-icon { font-size: 1.5rem; }
    .floating-text { font-size: 0.875rem; font-weight: 600; color: white; white-space: nowrap; }
    @keyframes floatY { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
    @media (max-width: 768px) { .floating-card { display: none; } }
    .wave-bottom { line-height: 0; margin-top: 4rem; }
    .wave-bottom svg { width: 100%; display: block; }
    .wave-bottom svg path { fill: white; }
    .contact-form-section { padding: 5rem 2rem; background: white; }
    .section-container { max-width: 900px; margin: 0 auto; }
    .form-card { background: var(--gray-50); border-radius: var(--radius-2xl); padding: 2.5rem; border: 1px solid var(--gray-200); box-shadow: var(--shadow-lg); }
    .form-header { text-align: center; margin-bottom: 2rem; }
    .form-icon { font-size: 2.5rem; margin-bottom: 1rem; }
    .form-header h2 { font-size: 1.8rem; font-weight: 800; color: var(--gray-800); margin-bottom: 0.5rem; }
    .form-header p { color: var(--gray-500); }
    .contact-form { display: flex; flex-direction: column; gap: 1.5rem; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
    @media (max-width: 768px) { .form-row { grid-template-columns: 1fr; } }
    .form-group { display: flex; flex-direction: column; gap: 0.5rem; }
    .form-group.full-width { grid-column: span 2; }
    @media (max-width: 768px) { .form-group.full-width { grid-column: span 1; } }
    .form-group label { font-size: 0.875rem; font-weight: 600; color: var(--gray-700); }
    .required { color: #ef4444; margin-left: 0.2rem; }
    .form-group input, .form-group select, .form-group textarea { padding: 0.75rem 1rem; border: 1.5px solid var(--gray-200); border-radius: var(--radius-lg); font-size: 0.9375rem; font-family: inherit; transition: all 0.2s; background: white; }
    .form-group input:focus, .form-group select:focus, .form-group textarea:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px rgba(46,204,113,0.1); }
    .error-message { font-size: 0.75rem; color: #ef4444; margin-top: 0.25rem; }
    .form-footer { display: flex; justify-content: center; margin-top: 1rem; }
    .contact-email-info { display: flex; align-items: center; justify-content: center; gap: 0.5rem; padding: 1rem; background: var(--primary-bg); border-radius: var(--radius-full); font-size: 0.875rem; margin-top: 1.5rem; flex-wrap: wrap; }
    .email-icon { font-size: 1.2rem; }
    .contact-email-info strong { color: var(--primary-dark); font-family: monospace; }
    .alert-success, .alert-error { padding: 0.75rem 1rem; border-radius: var(--radius-lg); font-size: 0.875rem; display: flex; align-items: center; gap: 0.5rem; margin-top: 1rem; }
    .alert-success { background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; }
    .alert-error { background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; }
    .footer { background: var(--gray-900); color: white; padding: 3rem 2rem 1.5rem; }
    .footer-container { max-width: 1200px; margin: 0 auto; display: grid; grid-template-columns: 1fr 2fr; gap: 3rem; margin-bottom: 2rem; }
    @media (max-width: 768px) { .footer-container { grid-template-columns: 1fr; gap: 2rem; } }
    .footer-brand .footer-logo { font-size: 1.4rem; font-weight: 800; margin-bottom: 0.75rem; }
    .footer-brand p { color: var(--gray-400); margin-bottom: 1rem; font-size: 0.9rem; }
    .footer-certs { display: flex; gap: 0.5rem; }
    .footer-certs span { font-size: 0.65rem; font-weight: 700; padding: 0.25rem 0.75rem; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.08); border-radius: var(--radius-full); color: var(--gray-400); }
    .footer-links { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2rem; }
    .footer-col h4 { font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: var(--gray-500); margin-bottom: 1rem; }
    .footer-col a { display: block; color: var(--gray-500); text-decoration: none; font-size: 0.8125rem; margin-bottom: 0.6rem; transition: all 0.2s; }
    .footer-col a:hover { color: var(--primary-light); transform: translateX(3px); }
    .footer-bottom { max-width: 1200px; margin: 0 auto; text-align: center; padding-top: 1.5rem; border-top: 1px solid rgba(255,255,255,0.07); }
    .footer-bottom p { font-size: 0.75rem; color: var(--gray-600); }
    @keyframes pulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.5; transform: scale(0.9); } }
  `]
})
export class ContactComponent {
  contactForm: FormGroup;
  isSubmitting = false;
  successMessage = '';
  errorMessage = '';

  constructor(private fb: FormBuilder, private http: HttpClient, private router: Router) {
    this.contactForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: [''],
      subject: ['', Validators.required],
      message: ['', [Validators.required, Validators.minLength(10)]]
    });
  }

  onSubmit(): void {
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      return;
    }
    this.isSubmitting = true;
    this.http.post('http://localhost:9091/api/contact', this.contactForm.value)
      .subscribe({
        next: () => {
          this.successMessage = 'Message envoyé !';
          this.contactForm.reset();
          this.isSubmitting = false;
          setTimeout(() => this.successMessage = '', 5000);
        },
        error: () => {
          this.errorMessage = 'Erreur. Réessayez.';
          this.isSubmitting = false;
          setTimeout(() => this.errorMessage = '', 5000);
        }
      });
  }

  navigateToRegister(): void {
    this.router.navigate(['/register']);
  }
}