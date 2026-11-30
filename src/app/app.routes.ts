import { Routes } from '@angular/router';
import { NotFoundComponent } from './features/not-found/not-found.component';
import { authGuard } from './core/services/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./features/dashboard/dashboard.component').then((module) => module.DashboardComponent),
  },
  {
    path: 'catalogo',
    loadComponent: () => import('./features/catalog/catalog.component').then((module) => module.CatalogComponent),
  },
  {
    path: 'administracion',
    canActivate: [authGuard],
    loadComponent: () => import('./features/administration/administration.component').then((module) => module.AdministrationComponent),
  },
  {
    path: 'visitas',
    canActivate: [authGuard],
    loadComponent: () => import('./features/visits/visits.component').then((module) => module.VisitsComponent),
  },
  {
    path: 'reportes',
    canActivate: [authGuard],
    loadComponent: () => import('./features/reports/reports.component').then((module) => module.ReportsComponent),
  },
  {
    path: 'back-office',
    loadComponent: () => import('./features/back-office/back-office.component').then((module) => module.BackOfficeComponent),
  },
  { path: '**', component: NotFoundComponent },
];
