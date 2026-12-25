import { Routes } from '@angular/router';
import { permissionGuard } from '@core/auth/guards';

export const FINANCE_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Finanzas · CRT',
    canActivate: [permissionGuard('finance.read', 'purchase.read', 'payment.method.read')],
    loadComponent: () => import('./finance-home').then((m) => m.FinanceHome),
  },
  {
    path: 'pagos',
    title: 'Bandeja de pagos · CRT',
    canActivate: [permissionGuard('purchase.read')],
    loadComponent: () => import('./payments').then((m) => m.FinancePayments),
  },
  {
    path: 'pagos/:id',
    title: 'Revisión de pago · CRT',
    canActivate: [permissionGuard('purchase.read')],
    loadComponent: () => import('./payment-detail').then((m) => m.FinancePayment),
  },
  {
    path: 'movimientos',
    title: 'Movimientos · CRT',
    canActivate: [permissionGuard('finance.read', 'payment.verify')],
    loadComponent: () => import('./movements').then((m) => m.FinanceMovements),
  },
  {
    path: 'excepciones',
    title: 'Excepciones de pago · CRT',
    canActivate: [permissionGuard('finance.read')],
    loadComponent: () => import('./cases').then((m) => m.FinanceCases),
  },
  {
    path: 'conciliacion',
    title: 'Conciliación · CRT',
    canActivate: [permissionGuard('finance.read', 'payment.evidence.read')],
    loadComponent: () => import('./reconciliation').then((m) => m.FinanceReconciliation),
  },
  {
    path: 'metodos',
    title: 'Métodos de pago · CRT',
    canActivate: [permissionGuard('payment.method.read')],
    loadComponent: () => import('./methods').then((m) => m.FinanceMethods),
  },
];
