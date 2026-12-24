import { MEDIA_ID, serviceDto, settingsDto } from '../../testing/content';
import { image, link, toBusinessInfo, toService } from './content.mappers';

describe('public content mapping', () => {
  it('builds image addresses only from a valid media id', () => {
    expect(image('/api/v1', 'https://evil.test/a.png', 'x')).toBeNull();
    expect(image('/api/v1', MEDIA_ID, 'x')?.srcset).toContain(`${MEDIA_ID}/thumbnail 320w`);
  });

  it('never trusts addresses or links that arrive with the content', () => {
    const service = toService('/api/v1', serviceDto as never);

    expect(service?.image?.url).toBe(`/api/v1/public/media/${MEDIA_ID}/large`);
    expect(service?.whatsappUrl).toBeNull();
    expect(service?.price).toMatch(/^Desde .*100/);
  });

  it('keeps only valid phones and https networks', () => {
    const info = toBusinessInfo(settingsDto as never);

    expect(info.phones).toEqual(['+51900000001']);
    expect(info.social.map((item) => item.label)).toEqual(['Instagram']);
  });

  it('renders calls to action only towards existing pages or https', () => {
    expect(link({ label: 'Ir', url: '/servicios/x' })?.internal).toBe(true);
    expect(link({ label: 'Ir', url: 'https://example.test/' })?.internal).toBe(false);
    expect(link({ label: 'Ir', url: '/productos' })).toBeNull();
    expect(link({ label: 'Ir', url: '//evil.test' })).toBeNull();
    expect(link({ label: 'Ir', url: 'javascript:alert(1)' })).toBeNull();
  });
});
