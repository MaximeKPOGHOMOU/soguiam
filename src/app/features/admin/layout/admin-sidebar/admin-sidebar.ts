// src/app/features/admin/layout/admin-sidebar/admin-sidebar.ts
import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { AuthService } from '../../../../shared/services/auth.service';

interface NavItem {
  label: string;
  path: string;
  icon: 'dashboard' | 'bien' | 'client' | 'compta' | 'rapport'
      | 'projet' | 'realisation' | 'temoignage' | 'message'
      | 'user' | 'settings' | 'visite';
}

@Component({
  selector: 'app-admin-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './admin-sidebar.html',
  styleUrl: './admin-sidebar.scss'
})
export class AdminSidebarComponent {
  readonly auth: AuthService = inject(AuthService);
  private readonly router: Router = inject(Router);

  @Input() open = false;

  @Output() toggle = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();

  readonly items: NavItem[] = [
    { label: 'Tableau de bord',  path: '/admin/dashboard',                  icon: 'dashboard' },
    { label: 'Biens',            path: '/admin/biens',                      icon: 'bien' },
    { label: 'Réalisations',     path: '/admin/realisations',               icon: 'realisation' },
    { label: 'Clients',          path: '/admin/clients',                    icon: 'client' },
    { label: 'Visites terrain',  path: '/admin/visites-terrain',            icon: 'visite' },
    { label: 'Messages',         path: '/admin/messages',                   icon: 'message' },
    { label: 'Comptabilité',     path: '/admin/comptabilite/transactions',  icon: 'compta' },
  ];

  onToggle(): void { this.toggle.emit(); }
  onClick(): void  { this.close.emit(); }

  async logout(): Promise<void> {
    try {
      await this.auth.signOut();
      this.router.navigate(['/admin/login']);
    } catch (err) {
      console.error('Logout error:', err);
    }
  }
}