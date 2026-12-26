import { InjectionToken } from '@angular/core';
import type { PaginatedResult } from '@/app/shared/types/paginated-result';
import type { Client, ClientSource, ClientStatus } from '../models/client.model';

export type CreateClientDto = Omit<Client, 'id'>;
export type UpdateClientDTO = Partial<CreateClientDto>;

export type ClientSortBy = 'name' | 'createdAt' | 'updatedAt';

export type SortDirection = 'asc' | 'desc';

export interface ClientFilterDto {
  search?: string;
  status?: ClientStatus[];
  source?: ClientSource[];
  company?: string;

  sortBy?: ClientSortBy;
  sortDirection?: SortDirection;

  page?: number;
  limit?: number;
}

export interface ClientRepository {
  findById(id: string): Promise<Client | null>;
  findByEmail(email: string): Promise<Client | null>;
  findAll(filters?: ClientFilterDto): Promise<PaginatedResult<Client>>;
  exists(id: string): Promise<boolean>;
  count(filters?: ClientFilterDto): Promise<number>;

  create(data: CreateClientDto): Promise<Client>;
  update(id: string, data: UpdateClientDTO): Promise<Client>;

  delete(id: string): Promise<void>;
  deleteMany(ids: string[]): Promise<void>;
}

export const CLIENT_REPOSITORY = new InjectionToken<ClientRepository>('CLIENT_REPOSITORY');
