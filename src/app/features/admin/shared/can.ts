import { Directive, effect, inject, input, TemplateRef, ViewContainerRef } from '@angular/core';
import { AdminSession } from '@core/auth/admin-session';

/**
 * Permission boundary: renders its content only with one of the listed permissions. It only
 * tidies the interface; the backend authorises every request.
 */
@Directive({ selector: '[appCan]' })
export class Can {
  readonly appCan = input.required<string | readonly string[]>();

  constructor() {
    const session = inject(AdminSession);
    const template = inject(TemplateRef);
    const container = inject(ViewContainerRef);
    effect(() => {
      const wanted = this.appCan();
      const allowed = (typeof wanted === 'string' ? [wanted] : wanted).some((p) => session.has(p));
      if (!allowed) container.clear();
      else if (!container.length) container.createEmbeddedView(template);
    });
  }
}
