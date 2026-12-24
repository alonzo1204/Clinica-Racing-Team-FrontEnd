/// <reference types="node" />
import {
  FetchBackend,
  HttpEvent,
  HttpRequest,
  HttpResponse,
  HttpParams,
} from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, Observable, of } from 'rxjs';
import { ServerApiBackend } from './server-api.backend';
import { originFrom } from './server-env';
import { detailPaths, robotsTxt } from './site-files';

describe('server rendering against the API', () => {
  const sent: string[] = [];

  function backend() {
    sent.length = 0;
    const next = {
      handle: (request: HttpRequest<unknown>): Observable<HttpEvent<unknown>> => {
        sent.push(request.urlWithParams);
        return of(new HttpResponse({ status: 200, body: {} }));
      },
    };
    TestBed.configureTestingModule({
      providers: [ServerApiBackend, { provide: FetchBackend, useValue: next }],
    });
    return TestBed.inject(ServerApiBackend);
  }

  const get = (target: ServerApiBackend, url: string, params?: HttpParams) =>
    firstValueFrom(target.handle(new HttpRequest('GET', url, { params })));

  afterEach(() => delete process.env['CRT_API_ORIGIN']);

  it('uses the configured origin whatever host the URL names, and caches', async () => {
    process.env['CRT_API_ORIGIN'] = 'http://api.internal:3000';
    const target = backend();
    const params = new HttpParams().set('page', 1);

    await get(target, 'http://attacker.test/api/v1/public/services', params);
    await get(target, '/api/v1/public/services', params);

    expect(sent).toEqual(['http://api.internal:3000/api/v1/public/services?page=1']);
  });

  it('never forwards private routes', async () => {
    process.env['CRT_API_ORIGIN'] = 'http://api.internal:3000';
    const target = backend();

    await expect(get(target, '/api/v1/admin/auth/me')).rejects.toMatchObject({ status: 503 });
    expect(sent).toEqual([]);
  });

  it('accepts web origins only', () => {
    expect(originFrom('https://crt.example.test/path')).toBe('https://crt.example.test');
    expect(originFrom('file:///etc/passwd')).toBeNull();
    expect(originFrom('https://user:pw@example.test')).toBeNull();
    expect(originFrom(undefined)).toBeNull();
  });

  it('invents no domain and survives a failing sitemap source', async () => {
    expect(robotsTxt(null)).not.toContain('Sitemap');
    const failing = () => Promise.reject(new Error('down'));
    expect(await detailPaths('http://api.internal', failing)).toEqual([]);
  });
});
