import { Pipe, inject } from '@angular/core';
import { LanguageService } from './language.service';

@Pipe({ name: 't', standalone: true, pure: false })
export class TranslatePipe {
  private readonly lang = inject(LanguageService);
  transform(key: string): string {
    // Access lang() to re-evaluate on toggle (impure pipe anyway)
    this.lang.lang();
    return this.lang.t(key as never) ?? key;
  }
}
