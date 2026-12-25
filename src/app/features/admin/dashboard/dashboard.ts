import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AdminOperationsApi } from '@api/admin/admin-operations.api';
import { AdminSession } from '@core/auth/admin-session';
import { ADMIN_NAV } from '@layouts/admin-layout/admin-nav';
import { AdminPageHeader } from '../shared/page-header';

/** Everyday jobs in the owner's words. Each one needs the permission to do it. */
const TASKS = [
  ['💳', 'Revisar pagos', 'Aprobar o rechazar comprobantes', '/admin/finanzas', 'purchase.read'],
  ['🏆', 'Crear un sorteo', 'Premio, precio y fechas', '/admin/raffles/nuevo', 'event.manage'],
  [
    '🧤',
    'Subir un producto',
    'Con foto y precio',
    '/admin/catalogo/productos/nuevo',
    'catalog.manage',
  ],
  [
    '🏍️',
    'Publicar una moto',
    'Ponerla en el showroom',
    '/admin/motocicletas/publicaciones/nuevo',
    'motorcycle.manage',
  ],
  [
    '🔥',
    'Lanzar una promoción',
    'Descuentos con fecha',
    '/admin/promociones/nuevo',
    'promotion.manage',
  ],
  ['📷', 'Subir fotos', 'Para productos, motos y sorteos', '/admin/multimedia', 'media.manage'],
  [
    '🖼️',
    'Cambiar la portada',
    'El flyer principal de la web',
    '/admin/contenido/banners',
    'banner.manage',
  ],
  [
    '📍',
    'Datos del negocio',
    'WhatsApp, dirección y horarios',
    '/admin/configuracion',
    'business.settings.manage',
  ],
] as const;

/**
 * Task shortcuts, a first-steps guide and every module. The list endpoints have no totals, so
 * only the queue figures the server reports are shown.
 */
@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, AdminPageHeader],
  template: `
    <app-admin-page-header heading="Administración" />
    @if (overview.hasValue()) {
      <p>
        Procesos del servidor: {{ overview.value().queue?.pending }} en cola y
        {{ overview.value().last24Hours?.failed }} fallidos en las últimas 24 horas.
      </p>
    }
    @if (groups().length) {
      @if (tasks().length) {
        <h2>¿Qué quieres hacer hoy?</h2>
        <ul class="tasks">
          @for (task of tasks(); track task[3]) {
            <li>
              <a [routerLink]="task[3]">
                <span aria-hidden="true">{{ task[0] }}</span>
                <strong>{{ task[1] }}</strong>
                <small>{{ task[2] }}</small>
              </a>
            </li>
          }
        </ul>

        <details class="start">
          <summary>¿Primera vez? Sigue estos pasos</summary>
          <ol>
            <li><strong>Completa los datos del negocio</strong>, sobre todo tu WhatsApp.</li>
            <li><strong>Sube tus fotos</strong> en Multimedia.</li>
            <li><strong>Crea productos o motos</strong> y pulsa «Publicar».</li>
            <li><strong>Pon una portada</strong> con tu mejor foto.</li>
            <li>
              <strong>Antes de un sorteo</strong>, ten listos premio, reglas y método de pago.
            </li>
          </ol>
        </details>
      }

      <h2>Todos los módulos</h2>
      <div class="modules">
        @for (group of groups(); track group.group) {
          <section>
            <h3>{{ group.group }}</h3>
            <ul>
              @for (link of group.links; track link.path) {
                <li>
                  <a [routerLink]="link.path">{{ link.label }}</a>
                </li>
              }
            </ul>
          </section>
        }
      </div>
    } @else {
      <p>Tu cuenta no tiene permisos sobre ningún módulo del panel.</p>
    }
  `,
  styleUrl: './dashboard.scss',
})
export class AdminDashboard {
  private readonly session = inject(AdminSession);
  private readonly operations = inject(AdminOperationsApi);
  protected readonly overview = rxResource({
    params: () => (this.session.has('automation.read') ? true : undefined),
    stream: () => this.operations.overview(),
  });
  protected readonly tasks = computed(() => TASKS.filter((task) => this.session.has(task[4])));
  protected readonly groups = computed(() =>
    ADMIN_NAV.map(({ group, links }) => ({
      group,
      links: links.filter((link) => link.read.some((p) => this.session.has(p))),
    })).filter(({ links }) => links.length),
  );
}
