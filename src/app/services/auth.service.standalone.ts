import { Injectable } from '@angular/core';
import type { KeycloakProfile } from 'keycloak-js';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  async login(): Promise<void> {
    console.info('📦 Standalone mode: Authentication disabled');
  }

  async logout(): Promise<void> {
    console.info('📦 Standalone mode: Authentication disabled');
  }

  async isLoggedIn(): Promise<boolean> {
    // Standalone mode: always return false (no auth)
    return false;
  }

  async getUserProfile(): Promise<KeycloakProfile | null> {
    return null;
  }

  async getUser(): Promise<KeycloakProfile | null> {
    return null;
  }

  async getUserRoles(): Promise<string[]> {
    return [];
  }
}
