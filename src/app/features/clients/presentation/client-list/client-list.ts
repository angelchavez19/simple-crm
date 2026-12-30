import { AsyncPipe, CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, debounceTime, distinctUntilChanged, type Observable } from 'rxjs';
import type {
  Client,
  ClientSource,
  ClientStatus,
} from '@/app/features/clients/models/client.model';
import { StatusBadge } from '@/app/shared/components/status-badge/status-badge';
import { InitialsPipe } from '@/app/shared/pipes/initials.pipe';
import type { PaginatedResult } from '@/app/shared/types/paginated-result';
import type { ClientSortBy, SortDirection } from '../../repositories/client.repository';
import { DEFAULT_CLIENT_FILTERS, GetClientsService } from '../../services/get-clients.service';

@Component({
  selector: 'crm-client-list',
  imports: [
    AsyncPipe,
    CurrencyPipe,
    DatePipe,
    InitialsPipe,
    ReactiveFormsModule,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './client-list.html',
  styleUrl: './client-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientListPage {
  private readonly clientService = inject(GetClientsService);

  readonly paginatedClients: Observable<PaginatedResult<Client>> =
    this.clientService.paginatedClients$;
  readonly loading: Observable<boolean> = this.clientService.loading$;

  // Filters
  readonly searchControl = new FormControl(this.clientService.currentFilters.search ?? '', {
    nonNullable: true,
  });
  readonly companyControl = new FormControl(this.clientService.currentFilters.company ?? '', {
    nonNullable: true,
  });
  readonly sortByControl = new FormControl<ClientSortBy>(
    this.clientService.currentFilters.sortBy ?? DEFAULT_CLIENT_FILTERS.sortBy,
    { nonNullable: true },
  );
  readonly limitControl = new FormControl<number>(
    this.clientService.currentFilters.limit ?? DEFAULT_CLIENT_FILTERS.limit,
    { nonNullable: true },
  );

  readonly statusFilter$ = new BehaviorSubject<ClientStatus[]>(
    this.clientService.currentFilters.status ?? [],
  );
  readonly sourceFilter$ = new BehaviorSubject<ClientSource[]>(
    this.clientService.currentFilters.source ?? [],
  );
  readonly sortDir$ = new BehaviorSubject<SortDirection>(
    this.clientService.currentFilters.sortDirection ?? DEFAULT_CLIENT_FILTERS.sortDirection,
  );

  constructor() {
    this.searchControl.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((search) => this.clientService.updateFilters({ search }));

    this.companyControl.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((company) => this.clientService.updateFilters({ company }));

    this.sortByControl.valueChanges
      .pipe(distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((sortBy) => this.clientService.updateFilters({ sortBy }));

    this.limitControl.valueChanges
      .pipe(distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((limit) => this.clientService.updateFilters({ limit: Number(limit) }));
  }

  updateStatus(status: ClientStatus | 'ALL'): void {
    const current = this.statusFilter$.value;

    if (status === 'ALL') {
      if (current.length === 0) {
        return;
      }

      this.statusFilter$.next([]);
      this.clientService.updateFilters({ status: [] });
      return;
    }

    const next = current.includes(status)
      ? current.filter((v) => v !== status)
      : [...current, status];

    this.statusFilter$.next(next);
    this.clientService.updateFilters({ status: next });
  }

  updateSource(source: ClientSource | 'ALL'): void {
    const current = this.sourceFilter$.value;

    if (source === 'ALL') {
      if (current.length === 0) {
        return;
      }

      this.sourceFilter$.next([]);
      this.clientService.updateFilters({ source: [] });
      return;
    }

    const next = current.includes(source)
      ? current.filter((v) => v !== source)
      : [...current, source];

    this.sourceFilter$.next(next);
    this.clientService.updateFilters({ source: next });
  }

  switchSortDir(): void {
    const next: SortDirection = this.sortDir$.value === 'asc' ? 'desc' : 'asc';
    this.sortDir$.next(next);
    this.clientService.updateFilters({ sortDirection: next });
  }

  previousPage(currentPage: number): void {
    if (currentPage > 1) {
      this.clientService.updateFilters({ page: currentPage - 1 });
    }
  }

  nextPage(currentPage: number, totalPages: number): void {
    if (currentPage < totalPages) {
      this.clientService.updateFilters({ page: currentPage + 1 });
    }
  }

  clearFilters(): void {
    this.searchControl.setValue(DEFAULT_CLIENT_FILTERS.search, { emitEvent: false });
    this.companyControl.setValue(DEFAULT_CLIENT_FILTERS.company, { emitEvent: false });
    this.sortByControl.setValue(DEFAULT_CLIENT_FILTERS.sortBy, { emitEvent: false });
    this.limitControl.setValue(DEFAULT_CLIENT_FILTERS.limit, { emitEvent: false });
    this.statusFilter$.next([]);
    this.sourceFilter$.next([]);
    this.sortDir$.next(DEFAULT_CLIENT_FILTERS.sortDirection);

    this.clientService.resetFilters();
  }

  readonly skeletonRows = [1, 2, 3, 4, 5, 6];
  readonly pageSizeOptions = [5, 10, 20, 50];

  readonly statusStyles: Record<
    ClientStatus,
    { avatar: string; pill: string; activePill: string }
  > = {
    Lead: {
      avatar: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
      pill: 'bg-slate-950 border-slate-800 text-slate-300 font-medium hover:border-sky-500/40 hover:text-sky-400',
      activePill: 'bg-sky-500/15 border-sky-500/50 text-sky-300 font-semibold',
    },
    Contactado: {
      avatar: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      pill: 'bg-slate-950 border-slate-800 text-slate-300 font-medium hover:border-amber-500/40 hover:text-amber-400',
      activePill: 'bg-amber-500/15 border-amber-500/50 text-amber-300 font-semibold',
    },
    Negociación: {
      avatar: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
      pill: 'bg-slate-950 border-slate-800 text-slate-300 font-medium hover:border-violet-500/40 hover:text-violet-400',
      activePill: 'bg-violet-500/15 border-violet-500/50 text-violet-300 font-semibold',
    },
    Cerrado: {
      avatar: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      pill: 'bg-slate-950 border-slate-800 text-slate-300 font-medium hover:border-emerald-500/40 hover:text-emerald-400',
      activePill: 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 font-semibold',
    },
  };

  readonly statuses: ClientStatus[] = ['Lead', 'Contactado', 'Negociación', 'Cerrado'];
  readonly sources: ClientSource[] = ['Web', 'Linkedin', 'Referido', 'Otro'];
}
