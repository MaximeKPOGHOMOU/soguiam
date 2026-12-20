// src/app/pages/admin/admin.routes.ts
import { Routes } from '@angular/router';
import { AdminLayout } from './layout/admin-layout/admin-layout';
import { authGuard } from '../../core/guards/auth-guard';

export const adminRoutes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./auth/login/login').then(m => m.LoginComponent)
  },
  {
    path: '',
    component: AdminLayout,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

      {
        path: 'dashboard',
        loadComponent: () =>
          import('./dashboard/dashboard/dashboard').then(m => m.DashboardComponent)
      },

      // Biens (URL /admin/biens)
      {
        path: 'biens',
        loadComponent: () =>
          import('./biens/biens-list/biens-list').then(m => m.BiensListComponent)
      },

      // ✅ Clients (URL /admin/clients)
      {
        path: 'clients',
        loadComponent: () =>
          import('./clients/clients-list/clients-list')
            .then(m => m.ClientsListComponent),
        title: 'Clients — SOGUIAM Admin'
      },

      // ✅ Nouveau client
      {
        path: 'clients/nouveau',
        loadComponent: () =>
          import('./clients/client-form/client-form')
            .then(m => m.ClientFormComponent),
        title: 'Nouveau client — SOGUIAM Admin'
      },

      // ✅ Modifier client
      {
        path: 'clients/:id/edit',
        loadComponent: () =>
          import('./clients/client-form/client-form')
            .then(m => m.ClientFormComponent),
        title: 'Modifier client — SOGUIAM Admin'
      },

      // ✅ Comptabilité — Transactions
      {
        path: 'comptabilite/transactions',
        loadComponent: () =>
          import('./comptabilite/transactions-list/transactions-list')
            .then(m => m.TransactionsListComponent),
        title: 'Transactions — SOGUIAM Admin'
      },
      {
  path: 'visites-terrain',
  loadComponent: () =>
    import('./visites-terrain/visites-terrain/visites-terrain')
      .then(m => m.VisitesTerrainComponent)
},
      {
        path: 'messages',
        loadComponent: () =>
          import('./messages/messages-list/messages-list')
            .then(m => m.MessagesListComponent),
        title: 'Messages — SOGUIAM Admin'
      },

      {
        path: 'projets',
        loadComponent: () =>
          import('./projets/projets-list/projets-list').then(m => m.ProjetsListComponent)
      },

      {
        path: 'realisations',
        loadComponent: () =>
          import('./realisations/realisations-list/realisations-list').then(m => m.RealisationsListComponent)
      },

      {
        path: 'utilisateurs',
        loadComponent: () =>
          import('./utilisateurs/utilisateurs-list/utilisateurs-list').then(m => m.UtilisateursListComponent)
      }
    ]
  }
];