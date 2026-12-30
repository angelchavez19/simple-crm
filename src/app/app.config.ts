import {
  type ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { CLIENT_REPOSITORY } from './features/clients/repositories/client.repository';
import { IndexedDbClientAdapter } from './features/clients/repositories/indexeddb.client.repository';
import { LocalStorageClientAdapter } from './features/clients/repositories/localstorage.client.repository';
import { SwitchableClientRepository } from './features/clients/repositories/switchable.client.repository';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    LocalStorageClientAdapter,
    IndexedDbClientAdapter,
    { provide: CLIENT_REPOSITORY, useClass: SwitchableClientRepository },
  ],
};
