import { phoneDigits, whatsappUrl } from './links';

describe('WhatsApp links', () => {
  it('normalises the number and encodes the message', () => {
    expect(whatsappUrl('+51 900-000-000', 'Hola & adiós', null, '¿Precio?')).toBe(
      `https://wa.me/51900000000?text=${encodeURIComponent('Hola & adiós\n¿Precio?')}`,
    );
    expect(whatsappUrl('+51900000000')).toBe('https://wa.me/51900000000');
  });

  it.each([null, '', '900000000', '+0123456789', '+51abc', '+1'])('rejects %s', (value) => {
    expect(phoneDigits(value)).toBeNull();
    expect(whatsappUrl(value, 'Hola')).toBeNull();
  });
});
