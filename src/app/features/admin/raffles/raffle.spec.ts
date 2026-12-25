import { buildForm, syncVisibility } from '../shared/form/form-model';
import { COMMERCIAL_FIELDS, raffleProblem, raffleResource } from './raffle.resource';

const base = {
  publishAt: '2026-01-01T00:00:00Z',
  opensAt: '2026-01-02T00:00:00Z',
  closesAt: '2026-01-03T00:00:00Z',
  drawAt: '2026-01-04T00:00:00Z',
  numberFrom: 1,
  numberTo: 100,
  capacity: 100,
};

describe('raffle rules', () => {
  it('requires ordered dates and enough numbers', () => {
    expect(raffleProblem(base)).toBeNull();
    expect(raffleProblem({ ...base, closesAt: base.opensAt })).toContain('fechas');
    expect(raffleProblem({ ...base, capacity: 101 })).toContain('cupo');
  });

  it('freezes commercial terms once published or out of draft', () => {
    const frozen = (record: object) => raffleResource.frozen?.(record as never);
    expect(frozen({ state: 'DRAFT', published: false })).toEqual([]);
    expect(frozen({ state: 'DRAFT', published: true })).toEqual(COMMERCIAL_FIELDS);
    expect(frozen({ state: 'OPEN', published: false })).toEqual(COMMERCIAL_FIELDS);
  });

  it('keeps frozen controls disabled', () => {
    const form = buildForm(raffleResource.fields, {});
    syncVisibility(raffleResource.fields, form, {}, COMMERCIAL_FIELDS);
    expect(form.controls['unitPrice'].disabled).toBe(true);
    expect(form.controls['name'].disabled).toBe(false);
  });
});
