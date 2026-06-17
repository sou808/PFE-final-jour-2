// register.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
  AbstractControl,
  ValidationErrors,
  ValidatorFn
} from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent implements OnInit, OnDestroy {
  form: FormGroup;
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  showPassword = false;
  showVerificationMessage = false;
  registeredEmail = '';
  resendLoading = false;
  resendMessage = '';
  isLoadingGoogle = false;

  // Toast message
  toastMessage = '';
  private toastTimeout: any;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.form = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      company:  ['', [Validators.required, Validators.minLength(2)]],
      email:    ['', [Validators.required, Validators.email, this.professionalEmailValidator()]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  ngOnInit(): void {
    // Handle email-verification token from query params
    const token = this.route.snapshot.queryParamMap.get('token');
    if (token) {
      this.verifyEmail(token);
    }

    const verified = this.route.snapshot.queryParamMap.get('verified');
    if (verified === 'true') {
      this.successMessage = '✅ Email vérifié avec succès ! Vous pouvez maintenant vous connecter.';
      setTimeout(() => this.router.navigate(['/login']), 3000);
    }
  }

  ngOnDestroy(): void {
    if (this.toastTimeout) clearTimeout(this.toastTimeout);
  }

  // ============================================================
  // TOAST HELPER
  // ============================================================
  private showTemporaryMessage(message: string, duration: number = 4000): void {
    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    this.toastMessage = message;
    this.toastTimeout = setTimeout(() => {
      this.toastMessage = '';
    }, duration);
  }

  // ============================================================
  // VALIDATORS
  // ============================================================
  professionalEmailValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;

      const forbiddenDomains = [
        'gmail.com', 'yahoo.com', 'hotmail.com',
        'outlook.com', 'live.com', 'aol.com',
        'icloud.com', 'mail.com', 'protonmail.com',
        'yandex.com', 'gmx.com', 'tutanota.com'
      ];

      const domain = (control.value as string).toLowerCase().split('@')[1];
      if (!domain) return { professionalEmail: true };
      return forbiddenDomains.includes(domain) ? { professionalEmail: true } : null;
    };
  }

  // ============================================================
  // PASSWORD STRENGTH
  // ============================================================
  getPasswordStrength(): number {
    const pwd = this.form.get('password')?.value || '';
    let strength = 0;
    if (pwd.length >= 6)  strength += 20;
    if (pwd.length >= 8)  strength += 20;
    if (/[A-Z]/.test(pwd)) strength += 20;
    if (/[0-9]/.test(pwd)) strength += 20;
    if (/[^A-Za-z0-9]/.test(pwd)) strength += 20;
    return Math.min(strength, 100);
  }

  getPasswordStrengthText(): string {
    const s = this.getPasswordStrength();
    if (s < 40) return 'Mot de passe faible';
    if (s < 75) return 'Mot de passe moyen';
    return 'Mot de passe fort';
  }

  // ============================================================
  // UI HELPERS
  // ============================================================
  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }

  goToRegister(): void {
    // Already on register page
  }

  loginWithGoogle(): void {
    this.isLoadingGoogle = true;
    window.location.href = 'http://localhost:9091/oauth2/authorization/google';
  }

  // ============================================================
  // FORM SUBMIT
  // ============================================================
  onSubmit(): void {
    if (this.form.invalid) {
      Object.keys(this.form.controls).forEach(key =>
        this.form.get(key)?.markAsTouched()
      );
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.showVerificationMessage = false;

    // Afficher un message temporaire "Envoi en cours"
    this.showTemporaryMessage('📧 Envoi de l\'email de vérification...', 2000);

    const payload = {
      name:        this.form.get('fullName')?.value,
      companyName: this.form.get('company')?.value,
      email:       this.form.get('email')?.value,
      password:    this.form.get('password')?.value
    };

    this.registeredEmail = payload.email;

    this.authService.register(payload).subscribe({
      next: (response: any) => {
        this.isLoading = false;
        if (response.requiresEmailVerification) {
          this.showVerificationMessage = true;
          this.showTemporaryMessage('✅ Email de vérification envoyé ! Vérifiez votre boîte de réception.', 5000);
          this.form.reset();
        } else {
          this.successMessage = response.message || 'Compte créé avec succès !';
          this.showTemporaryMessage('✅ Compte créé ! Redirection...', 3000);
          setTimeout(() => this.router.navigate(['/login']), 3000);
        }
      },
      error: (err) => {
        this.isLoading = false;
        this.showVerificationMessage = false;

        if (err.status === 409) {
          this.errorMessage = 'Cet email est déjà utilisé. Veuillez vous connecter ou utiliser un autre email.';
          this.showTemporaryMessage('❌ Cet email est déjà utilisé.', 4000);
        } else if (err.status === 403) {
          this.errorMessage = 'Ce compte n\'est pas encore vérifié. Vérifiez votre email.';
          this.registeredEmail = this.form.get('email')?.value;
          this.showVerificationMessage = true;
          this.showTemporaryMessage('📧 Compte existant mais non vérifié. Vérifiez votre email.', 4000);
        } else {
          this.errorMessage =
            err?.error?.error ||
            err?.error?.message ||
            'Une erreur est survenue lors de l\'inscription.';
          this.showTemporaryMessage('❌ Erreur lors de l\'inscription. Réessayez.', 4000);
        }
      }
    });
  }

  // ============================================================
  // EMAIL VERIFICATION
  // ============================================================
  verifyEmail(token: string): void {
    this.isLoading = true;
    this.authService.verifyEmail(token).subscribe({
      next: (response: any) => {
        this.isLoading = false;
        this.successMessage = response.message || '✅ Email vérifié avec succès !';
        this.showTemporaryMessage('✅ Email vérifié ! Redirection...', 3000);
        setTimeout(() => this.router.navigate(['/login'], { queryParams: { verified: 'true' } }), 3000);
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = err.error?.error || err.error?.message || 'Erreur lors de la vérification.';
        this.showTemporaryMessage('❌ ' + this.errorMessage, 5000);
      }
    });
  }

  resendVerificationEmail(): void {
    if (!this.registeredEmail) return;
    this.resendLoading = true;
    this.resendMessage = '';

    this.authService.resendVerificationEmail(this.registeredEmail).subscribe({
      next: (response: any) => {
        this.resendLoading = false;
        this.resendMessage = response.message || '✅ Email renvoyé !';
        this.showTemporaryMessage('📧 Email de vérification renvoyé !', 4000);
        setTimeout(() => (this.resendMessage = ''), 5000);
      },
      error: (err) => {
        this.resendLoading = false;
        this.resendMessage = err.error?.error || err.error?.message || '❌ Erreur lors du renvoi.';
        this.showTemporaryMessage('❌ Échec du renvoi. Réessayez plus tard.', 4000);
        setTimeout(() => (this.resendMessage = ''), 5000);
      }
    });
  }
}