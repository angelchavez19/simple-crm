import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, type Observable } from 'rxjs';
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

@Injectable({ providedIn: 'root' })
export class ClientService {
  private readonly repository = inject(CLIENT_REPOSITORY);
  private readonly data = new BehaviorSubject<PaginatedResult<Client>>(INITIAL_STATE);

  readonly paginatedClients$: Observable<PaginatedResult<Client>> = this.data.asObservable();

  constructor() {
    void this.loadClients();
  }

  async loadClients(filters?: ClientFilterDto): Promise<void> {
    const result = await this.repository.findAll(filters);
    this.data.next(result);
  }
}
