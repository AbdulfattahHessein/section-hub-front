import { Directive, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';
import { AuthStore } from './auth.store';
import { AppPermission } from './permissions';

/**
 * Structural directive that renders its content only when the current user
 * holds the given backend permission (resource:action).
 *
 * Usage: <button *appHasPermission="'users:create'">…</button>
 */
@Directive({ selector: '[appHasPermission]', standalone: true })
export class HasPermissionDirective {
  readonly appHasPermission = input.required<AppPermission | string>();

  private readonly store = inject(AuthStore);
  private readonly template = inject(TemplateRef<unknown>);
  private readonly container = inject(ViewContainerRef);
  private rendered = false;

  constructor() {
    effect(() => {
      // Track signals so the view updates when permissions load/change.
      const allowed = this.store.has(this.appHasPermission());
      this.store.initialized();
      if (allowed && !this.rendered) {
        this.container.createEmbeddedView(this.template);
        this.rendered = true;
      } else if (!allowed && this.rendered) {
        this.container.clear();
        this.rendered = false;
      }
    });
  }
}
