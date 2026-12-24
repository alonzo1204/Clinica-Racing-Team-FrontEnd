import { toRaffle, toResults } from './raffle.mappers';

const dto = {
  id: 'r1',
  slug: 'sorteo',
  name: 'Sorteo',
  effectiveState: 'OPEN',
  eligible: 'yes',
  unitPrice: '10.00',
  currency: 'PEN',
  capacity: -1,
  winnerMode: 'EXTERNAL_RESULT',
  closesAt: 'no es una fecha',
  streamUrl: 'javascript:alert(1)',
};

describe('raffle mappers', () => {
  it('drops unsafe or invalid values and never assumes eligibility', () => {
    const raffle = toRaffle('/api/v1', dto);

    expect(raffle).toMatchObject({
      eligible: false,
      capacity: null,
      closesAt: '',
      streamUrl: null,
      winnerMode: 'EXTERNAL_RESULT',
    });
    expect(toRaffle('/api/v1', { ...dto, effectiveState: 'INVENTED' })).toBeNull();
  });

  it('keeps only the prize, number and date of a result', () => {
    const [result] = toResults([{ prize: 1, ticket: '0001', participant: 'alguien' }]);

    expect(result).toEqual({ prize: 1, ticket: '0001', drawnOn: null });
  });
});
