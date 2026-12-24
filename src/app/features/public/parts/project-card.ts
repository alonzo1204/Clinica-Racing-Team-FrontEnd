import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Project } from '@api/content.models';
import { CrtCard } from '@shared/ui/card';
import { CrtMedia } from '@shared/ui/media';

@Component({
  selector: 'app-project-card',
  imports: [RouterLink, CrtCard, CrtMedia],
  template: `
    <app-crt-card interactive>
      <app-crt-media [image]="project().cover" />
      <h3>
        <a [routerLink]="['/proyectos', project().slug]">{{ project().title }}</a>
      </h3>
      @if (project().vehicle || project().category) {
        <p class="meta">{{ project().vehicle ?? project().category }}</p>
      }
    </app-crt-card>
  `,
})
export class ProjectCard {
  readonly project = input.required<Project>();
}
