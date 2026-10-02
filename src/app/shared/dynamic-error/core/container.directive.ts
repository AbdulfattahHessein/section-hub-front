import { Component, inject, ViewContainerRef } from '@angular/core';

export interface ContainerRef {
  container: ViewContainerRef;
}

@Component({
  selector: 'container',
  template: '',
  host: {
    '[style.display]': '"contents"',
  },
})
export class Container implements ContainerRef {
  container = inject(ViewContainerRef);
}
