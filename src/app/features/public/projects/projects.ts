import { Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ContentApi } from '@api/content.api';
import { CrtEmptyState } from '@shared/ui/empty-state';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { usePageSeo, usePageStatus } from '../page';
import { ProjectCard } from '../parts/project-card';

@Component({
  selector: 'app-projects',
  imports: [RouterLink, CrtEmptyState, CrtLoadState, CrtSectionHeading, ProjectCard],
  template: `
    <app-crt-section-heading [level]="1" heading="Proyectos">
      <p><a routerLink="/galeria">Ver todas las imágenes en la galería</a></p>
    </app-crt-section-heading>
    <app-crt-load-state [resource]="projects" />
    @if (projects.hasValue()) {
      <ul class="cards crt-stagger">
        @for (project of projects.value(); track project.slug) {
          <li><app-project-card [project]="project" /></li>
        }
      </ul>
      @if (!projects.value()!.length) {
        <app-crt-empty-state heading="Aún no hay proyectos publicados">
          <p>Vuelve pronto para conocer nuestros trabajos.</p>
        </app-crt-empty-state>
      }
    }
  `,
})
export class Projects {
  private readonly api = inject(ContentApi);
  protected readonly projects = rxResource({ stream: () => this.api.projects() });

  constructor() {
    usePageStatus(this.projects);
    usePageSeo(() => ({
      path: '/proyectos',
      title: 'Proyectos · CRT',
      description: 'Trabajos realizados y publicados por Clínica Racing Team.',
    }));
  }
}
