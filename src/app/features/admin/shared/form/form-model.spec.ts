import { FormGroup } from '@angular/forms';
import { Field, YES_NO } from './fields';
import { buildForm, syncVisibility, toBody } from './form-model';

const fields: Field[] = [
  { kind: 'text', key: 'name', label: 'Nombre', max: 10, required: true },
  { kind: 'text', key: 'slug', label: 'Slug', max: 10, createOnly: true },
  { kind: 'text', key: 'note', label: 'Nota', max: 10, nullable: true },
  { kind: 'select', key: 'abs', label: 'ABS', options: YES_NO, boolean: true },
  { kind: 'number', key: 'order', label: 'Orden', min: 0, max: 100, integer: true },
  { kind: 'tags', key: 'benefits', label: 'Beneficios', max: 2, maxLength: 20 },
  { kind: 'select', key: 'mode', label: 'Modo', options: [] },
  {
    kind: 'money',
    key: 'price',
    label: 'Precio',
    nullable: true,
    required: true,
    visible: (v) => v['mode'] === 'FIXED',
  },
  {
    kind: 'group',
    key: 'seo',
    label: 'SEO',
    keepEmpty: true,
    fields: [{ kind: 'text', key: 'title', label: 'Título', max: 10 }],
  },
  {
    kind: 'group',
    key: 'cta',
    label: 'Botón',
    fields: [{ kind: 'text', key: 'label', label: 'Texto', max: 10 }],
  },
];

const body = (form: FormGroup, editing = false) =>
  toBody(fields, form.getRawValue(), { editing, root: form.getRawValue() });

describe('admin form model', () => {
  it('leaves empty optional values out and sends null only where the API accepts it', () => {
    const form = buildForm(fields, { name: ' Casco ' });

    expect(body(form)).toEqual({ name: 'Casco', note: null, price: null, benefits: [], seo: {} });
  });

  it('converts booleans, numbers and line lists', () => {
    const form = buildForm(fields, { name: 'x', abs: false, order: 3, benefits: ['a', 'b'] });
    form.controls['benefits'].setValue('a\n\n  b  ');

    expect(body(form)).toMatchObject({ abs: false, order: 3, benefits: ['a', 'b'] });
  });

  it('omits create-only fields when editing', () => {
    const form = buildForm(fields, { name: 'x', slug: 'casco' });

    expect(body(form)['slug']).toBe('casco');
    expect(body(form, true)).not.toHaveProperty('slug');
  });

  it('ignores hidden fields for validity and validates them once shown', () => {
    const form = buildForm(fields, { name: 'x', mode: 'CONSULT' });
    syncVisibility(fields, form, form.getRawValue());
    expect(form.valid).toBe(true);

    form.controls['mode'].setValue('FIXED');
    syncVisibility(fields, form, form.getRawValue());
    expect(form.valid).toBe(false);
    form.controls['price'].setValue('10.00');
    expect(form.valid).toBe(true);
  });

  it('rejects markup, long text and malformed amounts', () => {
    const form = buildForm(fields, { name: '<b>', mode: 'FIXED', price: '10,5' });

    expect(form.controls['name'].errors?.['message']).toContain('<');
    expect(form.controls['price'].valid).toBe(false);
  });
});
