import { HttpBackend } from '@angular/common/http';
import { ApplicationConfig, inject, mergeApplicationConfig, TransferState } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { SITE_ORIGIN, SITE_ORIGIN_KEY } from '@core/config/site-origin';
import { ServerApiBackend } from '@core/server/server-api.backend';
import { originFrom } from '@core/server/server-env';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    { provide: HttpBackend, useClass: ServerApiBackend },
    {
      provide: SITE_ORIGIN,
      useFactory: () => {
        const origin = originFrom(process.env['PUBLIC_SITE_ORIGIN']);
        inject(TransferState).set(SITE_ORIGIN_KEY, origin);
        return origin;
      },
    },
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
