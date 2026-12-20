
import { Routes } from '@angular/router';
import { PublicLayoutComponent } from './features/public/layout/public-layout/public-layout';
import { adminRoutes } from './features/admin/admin.routes';

export const routes: Routes = [

  // ===== SITE PUBLIC =====
  {
    path: '',
    component: PublicLayoutComponent,
    children: [

      {
        path: '',
        redirectTo: 'accueil',
        pathMatch: 'full'
      },

      {
        path: 'accueil',
        loadComponent: () => import('./features/public/home/home')
          .then(m => m.HomeComponent),
        data: { title: 'Accueil' }
      },

      {
        path: 'biens',
        loadComponent: () => import('./features/public/properties/properties')
          .then(m => m.PropertiesComponent),
        data: { title: 'Nos biens' }
      },

      {
        path: 'biens/:id',
        loadComponent: () => import('./features/public/property-details/property-details')
          .then(m => m.PropertyDetailsComponent),
        data: { title: 'Détails du bien' }
      },

      {
        path: 'services',
        loadComponent: () => import('./features/public/services/services')
          .then(m => m.ServicesComponent),
        data: { title: 'Nos services' }
      },

      {
        path: 'realisations',
        loadComponent: () => import('./features/public/realisations/realisations')
          .then(m => m.RealisationsComponent),
        data: { title: 'Nos réalisations' }
      },

      {
        path: 'a-propos',
        loadComponent: () => import('./features/public/a-propos/a-propos')
          .then(m => m.AProposComponent),
        data: { title: 'À propos' }
      },

      {
        path: 'contact',
        loadComponent: () => import('./features/public/contact/contact')
          .then(m => m.ContactComponent),
        data: { title: 'Contact' }
      }
    ]
  },

  // ===== ADMIN =====
  {
    path: 'admin',
    children: adminRoutes,
    data: { title: 'Administration' }
  },

  // ===== PAGE INCONNUE =====
  { path: '**', redirectTo: 'accueil' }
];
