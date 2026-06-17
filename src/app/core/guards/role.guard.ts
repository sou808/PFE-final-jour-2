// role.guard.ts
import { Injectable } from '@angular/core';
import { Router, CanActivate, ActivatedRouteSnapshot } from '@angular/router';
import { TokenService } from '../services/token.service';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  
  constructor(
    private tokenService: TokenService,
    private router: Router
  ) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    const expectedRole = route.data['role'];
    
    const token = this.tokenService.get();
    if (!token) {
      this.router.navigate(['/login']);
      return false;
    }
    
    let userRole = '';
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      userRole = payload.role || payload.roles?.[0] || '';
    } catch (e) {
      console.error('Erreur décodage token:', e);
      this.router.navigate(['/login']);
      return false;
    }
    
    if (expectedRole && userRole !== expectedRole) {
      console.warn(`⛔ Accès refusé - Rôle requis: ${expectedRole}, Rôle actuel: ${userRole}`);
      this.router.navigate(['/dashboard']);
      return false;
    }
    
    return true;
  }
}

// AdminGuard - Version simplifiée pour vérifier seulement le rôle ADMIN
@Injectable({ providedIn: 'root' })
export class AdminGuard implements CanActivate {
  
  constructor(
    private tokenService: TokenService,
    private router: Router
  ) {}

  canActivate(): boolean {
    const token = this.tokenService.get();
    if (!token) {
      this.router.navigate(['/login']);
      return false;
    }
    
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const role = payload.role || payload.roles?.[0] || '';
      
      if (role === 'ADMIN') {
        return true;
      }
      
      console.warn('⛔ Accès admin refusé');
      this.router.navigate(['/dashboard']);
      return false;
      
    } catch (e) {
      this.router.navigate(['/login']);
      return false;
    }
  }
}