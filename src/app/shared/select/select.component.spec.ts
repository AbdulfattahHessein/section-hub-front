import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { SelectComponent, SelectOption } from './select.component';

const OPTIONS: SelectOption<string>[] = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma', disabled: true },
];

/** Mounts the select closed; the caller decides when to open it. */
function create(multiple = false): ComponentFixture<SelectComponent<string, boolean>> {
  TestBed.configureTestingModule({ providers: [provideTranslateService()] });

  const fixture = TestBed.createComponent(SelectComponent<string, boolean>);
  fixture.componentRef.setInput('options', OPTIONS);
  fixture.componentRef.setInput('multiple', multiple);
  fixture.detectChanges();

  return fixture;
}

async function open(fixture: ComponentFixture<SelectComponent<string, boolean>>) {
  fixture.componentInstance.open();
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

function options(fixture: ComponentFixture<SelectComponent<string, boolean>>): HTMLElement[] {
  return [
    ...(fixture.nativeElement.ownerDocument.querySelectorAll(
      '[role=option]',
    ) as NodeListOf<HTMLElement>),
  ];
}

describe('SelectComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('marks the listbox as multi-select only in multiple mode', async () => {
    const single = create();
    await open(single);
    const singleListbox = single.nativeElement.ownerDocument.querySelector('[role=listbox]');
    expect(singleListbox?.getAttribute('aria-multiselectable')).not.toBe('true');
    single.componentInstance.close();

    TestBed.resetTestingModule();
    const multi = create(true);
    await open(multi);
    const multiListbox = multi.nativeElement.ownerDocument.querySelector('[role=listbox]');
    expect(multiListbox?.getAttribute('aria-multiselectable')).toBe('true');
  });

  it('selects one option, closes and keeps the value', async () => {
    const fixture = create();
    await open(fixture);

    options(fixture)[1].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.value()).toBe('b');
    expect(fixture.componentInstance.opened()).toBe(false);
  });

  it('keeps the panel open and accumulates values in multiple mode', async () => {
    const fixture = create(true);
    await open(fixture);

    options(fixture)[0].click();
    fixture.detectChanges();
    options(fixture)[1].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.value()).toEqual(['a', 'b']);
    expect(fixture.componentInstance.opened()).toBe(true);
  });

  it('ignores disabled options', async () => {
    const fixture = create(true);
    fixture.componentInstance.value.set([]);
    await open(fixture);

    options(fixture)[2].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.value()).toEqual([]);
  });

  it('selects every enabled option and clears them again', async () => {
    const fixture = create(true);
    await open(fixture);

    fixture.componentInstance.selectAll();
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toEqual(['a', 'b']);

    fixture.componentInstance.clear();
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toEqual([]);
  });
});
