import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard',
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.DashboardPage),
  },
  {
    path: 'clients',
    loadComponent: () =>
      import('./features/clients/presentation/client-list/client-list').then(
        (m) => m.ClientListPage,
      ),
  },
  {
    path: 'clients/new',
    loadComponent: () =>
      import('./features/clients/presentation/client-form/client-form').then(
        (m) => m.ClientFormPage,
      ),
  },
  {
    path: 'clients/:id',
    loadComponent: () =>
      import('./features/clients/presentation/client-detail/client-detail').then(
        (m) => m.ClientDetailPage,
      ),
  },
  {
    path: 'clients/:id/edit',
    loadComponent: () =>
      import('./features/clients/presentation/client-form/client-form').then(
        (m) => m.ClientFormPage,
      ),
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
