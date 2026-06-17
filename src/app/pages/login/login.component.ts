import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {
  form: FormGroup;
  isLoading = false;
  isLoadingGoogle = false;
  errorMessage = '';
  successMessage = '';
  showPassword = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.form = this.fb.group({
      email:    ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      remember: [false]
    });
  }

  ngOnInit(): void {
    const verified = this.route.snapshot.queryParamMap.get('verified');
    if (verified === 'true') {
      this.successMessage = '✅ Email vérifié avec succès ! Vous pouvez vous connecter.';
    }

    const error   = this.route.snapshot.queryParamMap.get('error');
    const message = this.route.snapshot.queryParamMap.get('message');

    if (error === 'email_not_allowed' && message) {
      this.errorMessage = decodeURIComponent(message);
    } else if (error === 'invalid_email') {
      this.errorMessage = 'Email invalide reçu de Google.';
    } else if (error === 'oauth_failed') {
      this.errorMessage = 'La connexion avec Google a échoué. Veuillez réessayer.';
    } else if (error === 'verify_email' && message) {
      // ✅ Message de vérification email Google
      this.successMessage = decodeURIComponent(message);
    }
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  goToLogin(): void {
    console.log('Déjà sur la page de connexion');
  }

  goToRegister(): void {
    this.router.navigate(['/register']);
  }

  loginWithGoogle(): void {
    this.isLoadingGoogle = true;
    window.location.href = 'http://localhost:9091/oauth2/authorization/google';
  }

  onSubmit(): void {
    if (this.form.invalid) {
      Object.keys(this.form.controls).forEach(k => this.form.get(k)?.markAsTouched());
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    const email    = this.form.get('email')?.value;
    const password = this.form.get('password')?.value;

    this.authService.login(email, password).subscribe({
      next: (response: any) => {
        this.isLoading = false;

        const token = response.token;
        const user = {
          id:           response.userId,
          name:         response.name,
          emailContact: response.email,
          role:         (response.role || 'USER').replace('ROLE_', ''),
        };

        this.authService.saveSession(token, user);

        if (this.form.get('remember')?.value) {
          localStorage.setItem('rememberMe', 'true');
        }

        if (user.role === 'ADMIN') {
          this.router.navigate(['/admin']);
        } else {
          this.router.navigate(['/dashboard']);
        }
      },
      error: (err) => {
        this.isLoading = false;

        if (err.status === 401) {
          this.errorMessage = 'Email ou mot de passe incorrect.';
        } else if (err.status === 403) {
          this.errorMessage = "Votre compte n'est pas encore vérifié. Vérifiez votre email.";
        } else if (err.status === 404) {
          this.errorMessage = 'Aucun compte trouvé avec cet email.';
        } else if (err.status === 0) {
          this.errorMessage = 'Serveur inaccessible. Vérifiez que Spring Boot tourne sur le port 9091.';
        } else if (err.status === 400 && err.error?.error === 'google_account') {
          this.errorMessage = 'Ce compte utilise Google. Connectez-vous avec le bouton Google.';
        } else {
          this.errorMessage = err?.error?.message || err?.error?.error || 'Une erreur est survenue.';
        }
      }
    });
  }
}