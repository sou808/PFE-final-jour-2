import { Routes } from '@angular/router';
import { OAuth2RedirectComponent } from './pages/oauth-redirect.component';

export const routes: Routes = [
  { path: '', redirectTo: 'home', pathMatch: 'full' },

  // Auth
  { path: 'login', loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent) },
  { path: 'register', loadComponent: () => import('./pages/register/register.component').then(m => m.RegisterComponent) },
  { path: 'forgot-password', loadComponent: () => import('./pages/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent) },
  { path: 'reset-password', loadComponent: () => import('./pages/reset-password/reset-password.component').then(m => m.ResetPasswordComponent) },

  // OAuth2
  { path: 'oauth2/redirect', component: OAuth2RedirectComponent },
  
  // Pages publiques
  { path: 'home', loadComponent: () => import('./pages/home/home.component').then(m => m.HomeComponent) },
  { path: 'dashboard', loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent) },
  { path: 'features', loadComponent: () => import('./pages/features/features.component').then(m => m.FeaturesComponent) },
  { path: 'contact', loadComponent: () => import('./pages/contact/contact.component').then(m => m.ContactComponent) },
  { path: 'propos', loadComponent: () => import('./pages/propos/propos.component').then(m => m.ProposComponent) },

  // Admin
  { path: 'admin', loadComponent: () => import('./pages/admin/admin').then(m => m.AdminComponent) },

  { path: '**', redirectTo: 'login' }
];