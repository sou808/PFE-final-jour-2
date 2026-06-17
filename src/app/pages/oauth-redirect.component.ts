import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-oauth2-redirect',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="oauth-loading-container">
      <ng-container *ngIf="!errorMessage">
        <div class="loading-spinner"></div>
        <p>Connexion avec Google en cours...</p>
        <p class="loading-message">Veuillez patienter</p>
      </ng-container>

      <ng-container *ngIf="errorMessage">
        <div class="error-icon">✕</div>
        <p class="error-text">{{ errorMessage }}</p>
        <a class="back-link" (click)="goToLogin()">← Retour à la connexion</a>
      </ng-container>
    </div>
  `,
  styles: [`
    .oauth-loading-container {
      display: flex; flex-direction: column; align-items: center;
      justify-content: center; min-height: 100vh;
      background: linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%);
      font-family: 'Inter', sans-serif;
    }
    .loading-spinner {
      width: 50px; height: 50px;
      border: 4px solid #e5e7eb; border-top-color: #10b981;
      border-radius: 50%; animation: spin 0.8s linear infinite; margin-bottom: 20px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    p { color: #374151; font-size: 16px; margin: 8px 0; }
    .loading-message { font-size: 12px; color: #6b7280; }
    .error-icon {
      width: 50px; height: 50px; border-radius: 50%;
      background: #fee2e2; color: #ef4444; font-size: 24px;
      display: flex; align-items: center; justify-content: center; margin-bottom: 16px;
    }
    .error-text { color: #dc2626; font-size: 15px; text-align: center; max-width: 400px; padding: 0 20px; }
    .back-link { margin-top: 16px; color: #10b981; font-size: 14px; cursor: pointer; text-decoration: underline; }
  `]
})
export class OAuth2RedirectComponent implements OnInit {

  errorMessage = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      console.log('📥 OAuth2 params received:', params);

      const token  = params['token'];
      const email  = decodeURIComponent(params['email']  || '');
      const name   = decodeURIComponent(params['name']   || '');
      const userId = params['userId'];
      const role   = (params['role'] || 'USER').replace('ROLE_', '');

      const errorParam   = params['error'];
      const messageParam = params['message'];

      // ✅ Gestion erreur backend (email non vérifié, domaine bloqué, etc.)
      if (errorParam) {
        this.errorMessage = messageParam
          ? decodeURIComponent(messageParam)
          : 'Erreur de connexion Google.';
        setTimeout(() => {
          this.router.navigate(['/login'], {
            queryParams: { error: errorParam, message: messageParam }
          });
        }, 3000);
        return;
      }

      if (!token) {
        console.error('❌ No token received');
        this.errorMessage = 'Authentification échouée : aucun token reçu.';
        setTimeout(() => this.router.navigate(['/login']), 3000);
        return;
      }

      try {
        // ✅ Clé 'token' cohérente avec AuthService.isAuthenticated()
        localStorage.setItem('token', token);

        const user = {
          id:           parseInt(userId, 10),
          name:         name,
          emailContact: email,
          role:         role
        };
        localStorage.setItem('user', JSON.stringify(user));

        console.log('✅ OAuth2 success:', email, role);

        if (role === 'ADMIN') {
          this.router.navigate(['/admin']);
        } else {
          this.router.navigate(['/dashboard']);
        }

      } catch (err) {
        console.error('❌ Session error:', err);
        this.errorMessage = 'Erreur lors de la sauvegarde de la session.';
        setTimeout(() => this.router.navigate(['/login']), 3000);
      }
    });
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }
}