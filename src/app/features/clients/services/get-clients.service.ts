import { Injectable, inject } from '@angular/core';
import {
  BehaviorSubject,
  combineLatest,
  defer,
  from,
  type Observable,
  shareReplay,
  startWith,
  switchMap,
  tap,
} from 'rxjs';
import { StorageModeService } from '@/app/core/services/storage-mode.service';
import type { Client } from '@/app/features/clients/models/client.model';
import type { PaginatedResult } from '@/app/shared/types/paginated-result';
import { CLIENT_REPOSITORY, type ClientFilterDto } from '../repositories/client.repository';

const INITIAL_STATE: PaginatedResult<Client> = {
  items: [],
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
};

export const DEFAULT_CLIENT_FILTERS: Required<
  Pick<
    ClientFilterDto,
    'page' | 'limit' | 'sortBy' | 'sortDirection' | 'search' | 'company' | 'status' | 'source'
  >
> = {
  page: 1,
  limit: 10,
  sortBy: 'date',
  sortDirection: 'desc',
  search: '',
  company: '',
  status: [],
  source: [],
};

@Injectable({ providedIn: 'root' })
export class GetClientsService {
  private readonly repository = inject(CLIENT_REPOSITORY);
  private readonly storageMode = inject(StorageModeService);
  private readonly loading = new BehaviorSubject<boolean>(true);
  private readonly filters = new BehaviorSubject<ClientFilterDto>({ ...DEFAULT_CLIENT_FILTERS });

  readonly loading$: Observable<boolean> = this.loading.asObservable();
  readonly filters$: Observable<ClientFilterDto> = this.filters.asObservable();

  readonly paginatedClients$: Observable<PaginatedResult<Client>> = combineLatest([
    this.filters,
    this.storageMode.mode$,
  ]).pipe(
    switchMap(([filters]) =>
      defer(() => {
        this.loading.next(true);
        return from(this.repository.findAll(filters));
      }).pipe(
        tap({
          next: () => this.loading.next(false),
          error: () => this.loading.next(false),
        }),
      ),
    ),
    startWith(INITIAL_STATE),
    shareReplay(1),
  );

  get currentFilters(): ClientFilterDto {
    return this.filters.value;
  }

  updateFilters(partial: Partial<ClientFilterDto>): void {
    this.filters.next({ ...this.filters.value, page: 1, ...partial });
  }

  resetFilters(): void {
    this.filters.next({ ...DEFAULT_CLIENT_FILTERS });
  }

  refresh(): void {
    this.filters.next({ ...this.filters.value });
  }
}
