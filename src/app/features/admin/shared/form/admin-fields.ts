import { Component, inject, input } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { AdminMediaApi, MediaPurpose } from '@api/admin/admin-media.api';
import { CrtButton } from '@shared/ui/button';
import { AdminAttributes } from './admin-attributes';
import { AdminMediaPicker } from '../media/media-picker';
import { Field, FieldOf, FormValues } from './fields';
import { buildForm, errorText, imageGroup } from './form-model';
import { RefSelect } from './ref-select';

let nextId = 0;

/**
 * Renders field definitions against their reactive form, recursing into groups and lists.
 * Each block is a fieldset: the form section of the panel.
 */
@Component({
  selector: 'app-admin-fields',
  imports: [ReactiveFormsModule, CrtButton, RefSelect, AdminMediaPicker, AdminAttributes],
  templateUrl: './admin-fields.html',
  styleUrl: './admin-fields.scss',
})
export class AdminFields {
  readonly fields = input.required<readonly Field[]>();
  readonly form = input.required<FormGroup>();
  /** Values of the whole record, which visibility rules read. */
  readonly root = input.required<FormValues>();
  readonly submitted = input(false);
  readonly editing = input(false);
  /** Stored values, needed by the attribute editor. */
  readonly initial = input<FormValues>({});

  protected readonly media = inject(AdminMediaApi);
  protected readonly uid = `f${nextId++}`;

  protected control(field: Field) {
    return this.form().controls[field.key] as FormControl;
  }
  protected group(field: Field) {
    return this.form().controls[field.key] as FormGroup;
  }
  protected array(field: Field) {
    return this.form().controls[field.key] as FormArray<FormGroup>;
  }

  protected error(control: { touched: boolean; errors: unknown }): string {
    return control.errors && (this.submitted() || control.touched)
      ? errorText(control as FormControl)
      : '';
  }

  protected touch(control: FormArray | FormControl): void {
    control.markAsDirty();
    control.markAsTouched();
  }

  protected toggle(control: FormControl, value: string, checked: boolean): void {
    const current = control.value as string[];
    control.setValue(checked ? [...current, value] : current.filter((item) => item !== value));
    this.touch(control);
  }

  protected add(field: FieldOf<'list'>): void {
    this.array(field).push(buildForm(field.fields));
    this.touch(this.array(field));
  }

  protected remove(field: Field, index: number): void {
    this.array(field).removeAt(index);
    this.touch(this.array(field));
  }

  protected move(field: Field, index: number, step: number): void {
    const array = this.array(field);
    const item = array.at(index);
    array.removeAt(index);
    array.insert(index + step, item);
    this.touch(array);
  }

  protected async pickMedia(picker: AdminMediaPicker, field: FieldOf<'media'>): Promise<void> {
    const asset = await picker.pick([field.purpose]);
    if (!asset) return;
    this.control(field).setValue(asset.id);
    this.touch(this.control(field));
  }

  protected async addImage(picker: AdminMediaPicker, field: FieldOf<'images'>): Promise<void> {
    const asset = await picker.pick(field.purposes as readonly MediaPurpose[]);
    if (!asset) return;
    const array = this.array(field);
    const used = new Set(array.value.map((image) => image['slot']));
    const slot = field.slots.find((s) => !s.single || !used.has(s.value)) ?? field.slots[0];
    array.push(imageGroup({ mediaId: asset.id, slot: slot.value }));
    this.touch(array);
  }
}
