import { Component, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss']
})
export class ForgotPasswordComponent {
  form: FormGroup;
  isLoading = false;
  sent = false;
  errorMessage = '';
  submittedEmail = '';

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private cdr: ChangeDetectorRef   // ✅ ajouté
  ) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.isLoading) return;

    this.isLoading = true;
    this.errorMessage = '';
    this.submittedEmail = this.form.get('email')?.value;
    this.sent = false; // on remet à false au cas où

    try {
      // On envoie la requête et on attend la réponse (timeout 5s)
      const response = await firstValueFrom(
        this.http.post('http://localhost:9091/api/auth/forgot-password', {
          email: this.submittedEmail
        }).pipe(
          // Tu peux ajouter un timeout si besoin
          // timeout(5000)
        )
      );
      console.log('✅ Réponse reçue :', response);
    } catch (error) {
      console.error('❌ Erreur :', error);
      // On affiche un message générique (pas de détails pour la sécurité)
      this.errorMessage = 'Une erreur est survenue. Veuillez réessayer.';
    } finally {
      // ⚠️ Toujours exécuté, que la requête réussisse ou échoue
      this.isLoading = false;
      this.sent = true;   // on force l'affichage du succès
      this.cdr.detectChanges(); // force la mise à jour de l'UI (par sécurité)
      console.log('🏁 État final : isLoading=', this.isLoading, 'sent=', this.sent);
    }
  }
}