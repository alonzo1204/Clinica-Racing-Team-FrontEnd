import { AbstractControl, FormArray, FormControl, FormGroup, ValidatorFn } from '@angular/forms';
import { Validators } from '@angular/forms';
import { Field, FieldOf, FormValues, ImageSlot } from './fields';

export type Control = AbstractControl;

const NO_MARKUP = /^[^<>]*$/;
const MONEY = /^(0|[1-9]\d{0,11})\.\d{2}$/;
const PHONE = /^\+[1-9]\d{6,14}$/;

const matches =
  (pattern: RegExp, message: string): ValidatorFn =>
  ({ value }) =>
    typeof value === 'string' && value.trim() && !pattern.test(value.trim()) ? { message } : null;

const httpsAddress: ValidatorFn = ({ value }) => {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return null;
  } catch {
    // Falls through to the message.
  }
  return { message: 'Usa una dirección completa que empiece por https://.' };
};

const lines = (value: unknown) =>
  String(value ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

function validators(field: Field): ValidatorFn[] {
  const list: ValidatorFn[] = [];
  if (field.required) {
    list.push(({ value }) =>
      value === null || value === undefined || String(value).trim() === ''
        ? { message: 'Este campo es obligatorio.' }
        : null,
    );
  }
  switch (field.kind) {
    case 'text':
    case 'textarea':
      list.push(Validators.maxLength(field.max), matches(NO_MARKUP, 'No uses los signos < ni >.'));
      if (field.pattern) {
        list.push(matches(field.pattern, field.patternHint ?? 'Formato no válido.'));
      }
      break;
    case 'email':
      list.push(Validators.email, Validators.maxLength(254));
      break;
    case 'phone':
      list.push(matches(PHONE, 'Usa el formato internacional, por ejemplo +51999888777.'));
      break;
    case 'url':
      list.push(httpsAddress);
      break;
    case 'money':
      list.push(matches(MONEY, 'Usa punto y dos decimales, por ejemplo 150.00.'));
      break;
    case 'number':
      list.push(Validators.min(field.min), Validators.max(field.max));
      if (field.integer) {
        list.push(({ value }) =>
          value !== null && value !== '' && !Number.isInteger(Number(value))
            ? { message: 'Usa un número entero.' }
            : null,
        );
      }
      break;
    case 'tags':
      list.push(({ value }) => {
        const items = lines(value);
        if (items.length > field.max) return { message: `Máximo ${field.max} líneas.` };
        const bad = items.some(
          (item) =>
            item.length > field.maxLength ||
            !NO_MARKUP.test(item) ||
            (field.pattern && !field.pattern.test(item)),
        );
        return bad
          ? { message: `Revisa las líneas (máximo ${field.maxLength} caracteres).` }
          : null;
      });
      break;
  }
  return list;
}

export function errorText(control: Control): string {
  const errors = control.errors;
  if (!errors) return '';
  if (errors['message']) return errors['message'];
  if (errors['maxlength']) return `Máximo ${errors['maxlength'].requiredLength} caracteres.`;
  if (errors['email']) return 'Correo no válido.';
  if (errors['min']) return `El mínimo es ${errors['min'].min}.`;
  if (errors['max']) return `El máximo es ${errors['max'].max}.`;
  return 'Valor no válido.';
}

/** ISO instant to the value of `datetime-local`, in the browser time zone. */
export function toLocalDateTime(value: unknown): string {
  const date = typeof value === 'string' ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

export function imageGroup(image: FormValues = {}): FormGroup {
  return new FormGroup({
    mediaId: new FormControl(String(image['mediaId'] ?? '')),
    slot: new FormControl(String(image['slot'] ?? '')),
    alt: new FormControl(String(image['alt'] ?? ''), [
      Validators.required,
      Validators.maxLength(240),
      matches(NO_MARKUP, 'No uses los signos < ni >.'),
    ]),
    stage: new FormControl(String(image['stage'] ?? '')),
  });
}

/** Slot and stage rules the backend applies to the images of a record. */
export function imageRules(slots: readonly ImageSlot[]): ValidatorFn {
  return (control) => {
    const images = control.value as { slot: string; stage: string }[];
    for (const slot of slots) {
      const used = images.filter((image) => image.slot === slot.value);
      if (slot.single && used.length > 1) return { message: `Solo una imagen «${slot.label}».` };
      if (slot.staged && used.some((image) => !image.stage)) {
        return { message: `Indica la etapa de cada imagen «${slot.label}».` };
      }
    }
    return null;
  };
}

export function buildControl(field: Field, value: unknown): Control {
  switch (field.kind) {
    case 'group':
      return buildForm(field.fields, value as FormValues | undefined);
    case 'attributes':
      // The controls appear once the category definitions arrive.
      return new FormGroup({});
    case 'list':
      return new FormArray(
        ((value as FormValues[] | undefined) ?? []).map((item) => buildForm(field.fields, item)),
      );
    case 'images':
      return new FormArray(
        ((value as FormValues[] | undefined) ?? []).map(imageGroup),
        imageRules(field.slots),
      );
    case 'checkbox':
      return new FormControl(value === true);
    case 'checks':
      return new FormControl(Array.isArray(value) ? value : []);
    case 'tags':
      return new FormControl(Array.isArray(value) ? value.join('\n') : '', validators(field));
    case 'datetime':
      return new FormControl(toLocalDateTime(value), validators(field));
    case 'number':
      return new FormControl(typeof value === 'number' ? value : null, validators(field));
    default:
      return new FormControl(
        value === null || value === undefined ? '' : String(value),
        validators(field),
      );
  }
}

export function buildForm(fields: readonly Field[], value?: FormValues | null): FormGroup {
  return new FormGroup(
    Object.fromEntries(fields.map((field) => [field.key, buildControl(field, value?.[field.key])])),
  );
}

/** Hidden fields must not block saving. Disabled controls are skipped by validation. */
export function syncVisibility(
  fields: readonly Field[],
  form: FormGroup,
  root: FormValues,
  frozen: readonly string[] = [],
): void {
  for (const field of fields) {
    const control = form.controls[field.key];
    if (frozen.includes(field.key)) {
      control.disable({ emitEvent: false });
      continue;
    }
    const visible = field.visible?.(root) ?? true;
    if (visible === control.disabled && !(field.createOnly && control.disabled && !visible)) {
      if (visible) control.enable({ emitEvent: false });
      else control.disable({ emitEvent: false });
    }
    if (visible && field.kind === 'group') syncVisibility(field.fields, control as FormGroup, root);
  }
}

export interface BodyOptions {
  editing: boolean;
  root: FormValues;
}

const isEmptyObject = (value: unknown) =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  Object.keys(value).length === 0;

/** `undefined` leaves the property out of the request body. */
function toValue(field: Field, value: unknown, options: BodyOptions): unknown {
  const empty = field.nullable ? null : undefined;
  switch (field.kind) {
    case 'group': {
      const body = toBody(field.fields, (value ?? {}) as FormValues, options);
      return isEmptyObject(body) && !field.keepEmpty ? empty : body;
    }
    case 'attributes':
      return Object.fromEntries(
        Object.entries((value ?? {}) as FormValues).flatMap(([key, item]) => {
          if (item === '' || item === null || (Array.isArray(item) && !item.length)) return [];
          return [[key, item]];
        }),
      );
    case 'list':
      return ((value ?? []) as FormValues[]).map((item) =>
        toBody(field.fields, item, { ...options, editing: false }),
      );
    case 'images':
      return ((value ?? []) as FormValues[]).map(({ mediaId, slot, alt, stage }) => ({
        mediaId,
        slot,
        alt: String(alt).trim(),
        ...(field.slots.find((s) => s.value === slot)?.staged && { stage }),
      }));
    case 'tags':
      return lines(value);
    case 'checkbox':
      return value === true;
    case 'checks':
      return value;
    case 'number':
      return value === null || value === '' ? empty : Number(value);
    case 'datetime':
      return value ? new Date(String(value)).toISOString() : empty;
    default: {
      const text = String(value ?? '').trim();
      if (!text) return empty;
      return field.kind === 'select' && field.boolean ? text === 'true' : text;
    }
  }
}

/** Builds the request body from the raw form value, following the field definitions. */
export function toBody(
  fields: readonly Field[],
  value: FormValues,
  options: BodyOptions,
): FormValues {
  const body: FormValues = {};
  for (const field of fields) {
    if (field.createOnly && options.editing) continue;
    const visible = field.visible?.(options.root) ?? true;
    const result = visible
      ? toValue(field, value[field.key], options)
      : field.nullable
        ? null
        : undefined;
    if (result !== undefined) body[field.key] = result;
  }
  return body;
}

/** Controls for attribute definitions, filled with the values already stored. */
export function setAttributeControls(
  group: FormGroup,
  fields: readonly FieldOf<Field['kind']>[],
  values: FormValues,
): void {
  for (const key of Object.keys(group.controls)) group.removeControl(key, { emitEvent: false });
  for (const field of fields) {
    group.addControl(field.key, buildControl(field, values[field.key]), { emitEvent: false });
  }
}
