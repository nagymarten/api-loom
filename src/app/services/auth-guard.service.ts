import { Injectable, inject } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { KeycloakService } from 'keycloak-angular';

@Injectable({
  providedIn: 'root',
})
export class AuthGuardService implements CanActivate {
  private keycloakService = inject(KeycloakService);

  constructor(private router: Router) {}

  async canActivate(): Promise<boolean | UrlTree> {
    const isLoggedIn = await this.keycloakService.isLoggedIn();
    return isLoggedIn ? true : this.router.createUrlTree(['/login']);
  }
}
