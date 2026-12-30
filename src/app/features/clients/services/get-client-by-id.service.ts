import { Injectable, inject } from '@angular/core';
import { catchError, defer, map, type Observable, of, startWith } from 'rxjs';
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
  private repository = inject(CLIENT_REPOSITORY);

  execute(id: string): Observable<ClientState> {
    return defer(() => this.repository.findById(id)).pipe(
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
    );
  }
}
