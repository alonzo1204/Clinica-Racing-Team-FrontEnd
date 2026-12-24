import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AdminEndpoint, AdminRecord } from '@api/admin/admin.models';
import { AdminSession } from '@core/auth/admin-session';
import { ApiError } from '@core/http/api-error';
import { Confirm } from '@layouts/admin-layout/confirm';
import { httpProviders } from '../../../../testing/http';
import { Resource } from './resource';
import { ResourceEditor } from './resource-editor';

const stored: AdminRecord = { id: 'r1', version: 3, status: 'DRAFT', name: 'Casco' };

async function setup(permissions: string[] = ['x.manage'], record = stored) {
  const endpoint = {
    list: vi.fn(),
    get: vi.fn(() => of(record)),
    create: vi.fn(),
    update: vi.fn(() => of({ ...record, version: 4 })),
    archive: vi.fn(() => of({ ...record, status: 'ARCHIVED' as const })),
    publish: vi.fn(() => of({ ...record, status: 'PUBLISHED' as const, version: 4 })),
    unpublish: vi.fn(),
  } satisfies AdminEndpoint;
  const resource: Resource = {
    path: '/admin/x',
    title: 'Cosas',
    singular: 'cosa',
    read: ['x.read'],
    manage: 'x.manage',
    endpoint: () => endpoint,
    name: (r) => String(r['name']),
    columns: [],
    fields: [{ kind: 'text', key: 'name', label: 'Nombre', max: 20, required: true }],
  };
  TestBed.configureTestingModule({
    providers: [
      httpProviders,
      provideRouter([]),
      { provide: AdminSession, useValue: { has: (p: string) => permissions.includes(p) } },
    ],
  });
  const fixture = TestBed.createComponent(ResourceEditor);
  fixture.componentRef.setInput('resource', resource);
  fixture.componentRef.setInput('id', 'r1');
  await fixture.whenStable();
  const element: HTMLElement = fixture.nativeElement;

  const input = () => element.querySelector('input') as HTMLInputElement;
  const type = async (value: string) => {
    input().value = value;
    input().dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };
  const button = (name: string) =>
    [...element.querySelectorAll('button')].find((b) => b.textContent?.trim() === name);
  const click = async (name: string) => {
    button(name)?.click();
    await fixture.whenStable();
  };
  return { fixture, element, endpoint, input, type, button, click };
}

describe('admin resource editor', () => {
  it('saves with the stored version and reports success only after the server answers', async () => {
    const { element, endpoint, type, click, fixture } = await setup();
    const answer = new Subject<AdminRecord>();
    endpoint.update.mockReturnValue(answer);

    await type('Casco nuevo');
    await click('Guardar cambios');
    await click('Guardar cambios');

    expect(endpoint.update).toHaveBeenCalledTimes(1);
    expect(endpoint.update).toHaveBeenCalledWith('r1', { name: 'Casco nuevo', version: 3 });
    expect(element.textContent).not.toContain('Cambios guardados');

    answer.next({ ...stored, version: 4, name: 'Casco nuevo' });
    answer.complete();
    await fixture.whenStable();
    await vi.waitFor(() => expect(element.textContent).toContain('Cambios guardados'));
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(false);
  });

  it('does not send an invalid form', async () => {
    const { element, endpoint, type, click } = await setup();

    await type('');
    await click('Guardar cambios');

    expect(endpoint.update).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Este campo es obligatorio.');
  });

  it.each([
    [new ApiError('conflict', 409), 'conflicto'],
    [new ApiError('authorization', 403), 'no tiene permiso'],
    [new ApiError('validation', 422), 'rechazó los datos'],
    [new ApiError('rate-limit', 429), 'Demasiadas solicitudes'],
  ])('explains a %s failure and keeps the changes', async (error, message) => {
    const { element, endpoint, type, click, input, fixture } = await setup();
    endpoint.update.mockReturnValue(throwError(() => error));

    await type('Otro');
    await click('Guardar cambios');

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(message);
    expect(input().value).toBe('Otro');
    expect(fixture.componentInstance.hasUnsavedChanges()).toBe(true);
  });

  it('blocks publishing unsaved changes and confirms before publishing', async () => {
    const { endpoint, type, button, click } = await setup();
    const ask = vi.spyOn(TestBed.inject(Confirm), 'ask').mockResolvedValue(false);

    await click('Publicar');
    expect(ask).toHaveBeenCalled();
    expect(endpoint.publish).not.toHaveBeenCalled();

    ask.mockResolvedValue(true);
    await click('Publicar');
    expect(endpoint.publish).toHaveBeenCalledWith('r1', 3);
    expect(button('Despublicar')).toBeDefined();

    await type('Cambio');
    expect(button('Despublicar')?.disabled).toBe(true);
  });

  it('archives only after confirmation', async () => {
    const { endpoint, click, element } = await setup();
    vi.spyOn(TestBed.inject(Confirm), 'ask').mockResolvedValue(true);

    await click('Archivar');

    expect(endpoint.archive).toHaveBeenCalledWith('r1', 3);
    expect(element.textContent).toContain('Registro archivado');
  });

  it('is read only without the manage permission', async () => {
    const { input, button, element } = await setup([]);

    expect(input().disabled).toBe(true);
    expect(button('Guardar cambios')).toBeUndefined();
    expect(element.textContent).toContain('x.manage');
  });
});
