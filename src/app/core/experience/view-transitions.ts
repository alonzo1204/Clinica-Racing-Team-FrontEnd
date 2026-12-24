import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, ViewTransitionInfo } from '@angular/router';
import { ExperiencePreferencesService } from './experience-preferences';

export function snapshotPath(root: ActivatedRouteSnapshot): string {
  const segments: string[] = [];
  for (let node: ActivatedRouteSnapshot | null = root; node; node = node.firstChild) {
    segments.push(...node.url.map((segment) => segment.path));
  }
  return `/${segments.join('/')}`;
}

/** Signed-in content. Login and outage pages are public. */
export function isPrivatePath(path: string): boolean {
  return /^\/(admin|account)(?!\/(login|unavailable))(\/|$)/.test(path);
}

export function handleViewTransition({ from, transition }: ViewTransitionInfo): void {
  const still = inject(ExperiencePreferencesService).motionLevel() === 'none';
  // Never keep a snapshot of private content on screen after logout or a session change.
  if (still || isPrivatePath(snapshotPath(from))) transition.skipTransition();
}
