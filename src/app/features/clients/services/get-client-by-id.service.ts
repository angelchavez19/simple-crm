import { Injectable, inject } from '@angular/core';
import { catchError, defer, map, type Observable, of, startWith, switchMap } from 'rxjs';
import { StorageModeService } from '@/app/core/services/storage-mode.service';
import type { Client } from '../models/client.model';
import { CLIENT_REPOSITORY } from '../repositories/client.repository';

export interface ClientState {
  client: Client | null;
  loading: boolean;
  error: boolean;
}

export const INITIAL_STATE: ClientState = {
  client: null,
  loading: true,
  error: false,
};

@Injectable({ providedIn: 'root' })
export class GetClientByIdService {
  private readonly repository = inject(CLIENT_REPOSITORY);
  private readonly storageMode = inject(StorageModeService);

  execute(id: string): Observable<ClientState> {
    return this.storageMode.mode$.pipe(
      switchMap(() =>
        defer(() => this.repository.findById(id)).pipe(
          map((client) => ({
            client,
            loading: false,
            error: false,
          })),
          startWith(INITIAL_STATE),
          catchError(() =>
            of({
              client: null,
              loading: false,
              error: true,
            }),
          ),
        ),
      ),
    );
  }
}
