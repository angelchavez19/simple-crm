import { AsyncPipe, CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Observable } from 'rxjs';
import type { Client, ClientStatus } from '@/app/features/clients/models/client.model';
import { InitialsPipe } from '@/app/shared/pipes/initials.pipe';
import type { PaginatedResult } from '@/app/shared/types/paginated-result';
import { ClientService } from '../../services/clients.services';

@Component({
  selector: 'crm-client-list',
  imports: [AsyncPipe, CurrencyPipe, DatePipe, InitialsPipe, RouterLink],
  templateUrl: './client-list.html',
  styleUrl: './client-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientListPage {
  paginatedClients: Observable<PaginatedResult<Client>>;

  clientService = inject(ClientService);

  constructor() {
    this.paginatedClients = this.clientService.paginatedClients$;
  }

  readonly statusStyles: Record<ClientStatus, { avatar: string; badge: string; pill: string }> = {
    Lead: {
      avatar: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
      badge: 'bg-sky-500/15 text-sky-400 ring-sky-500/30',
      pill: 'hover:border-sky-500/40 hover:text-sky-400',
    },
    Contactado: {
      avatar: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      badge: 'bg-amber-500/15 text-amber-400 ring-amber-500/30',
      pill: 'hover:border-amber-500/40 hover:text-amber-400',
    },
    Negociación: {
      avatar: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
      badge: 'bg-violet-500/15 text-violet-400 ring-violet-500/30',
      pill: 'hover:border-violet-500/40 hover:text-violet-400',
    },
    Cerrado: {
      avatar: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      badge: 'bg-emerald-500/15 text-emerald-400 ring-emerald-500/30',
      pill: 'hover:border-emerald-500/40 hover:text-emerald-400',
    },
  };

  readonly statuses: ClientStatus[] = ['Lead', 'Contactado', 'Negociación', 'Cerrado'];
}
