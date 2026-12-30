import { Injectable } from '@angular/core';
import { mockClients } from '@/app/mocks/mock-clients';
import type { PaginatedResult } from '@/app/shared/types/paginated-result';
import type { Client, ClientNote, ClientOpportunity, ClientStatus } from '../models/client.model';
import type {
  ClientFilterDto,
  ClientRepository,
  CreateClientDto,
  CreateClientNoteDto,
  CreateClientOpportunityDto,
  UpdateClientDTO,
} from './client.repository';

const STATUS_ORDER: Record<ClientStatus, number> = {
  Lead: 0,
  Contactado: 1,
  Negociación: 2,
  Cerrado: 3,
};

@Injectable()
export class LocalStorageClientAdapter implements ClientRepository {
  private readonly key = 'crm.clients';
  private readonly delayMs = 350;

  constructor() {
    this.initializeData();
  }

  private delay(): Promise<void> {
    if (this.delayMs <= 0) {
      return Promise.resolve();
    }

    return new Promise((resolve) => setTimeout(resolve, this.delayMs));
  }

  private getData(): Client[] {
    const raw = localStorage.getItem(this.key);
    if (!raw) {
      return [];
    }

    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as Client[]) : [];
    } catch {
      return [];
    }
  }

  private setData(clients: Client[]): void {
    localStorage.setItem(this.key, JSON.stringify(clients));
  }

  private initializeData(): void {
    if (localStorage.getItem(this.key) === null) {
      this.setData(mockClients);
    }
  }

  private applyFilters(clients: Client[], filters?: ClientFilterDto): Client[] {
    if (!filters) {
      return clients;
    }

    const search = filters.search?.trim().toLowerCase();
    const company = filters.company?.trim().toLowerCase();
    const statuses = filters.status?.length ? new Set(filters.status) : null;
    const sources = filters.source?.length ? new Set(filters.source) : null;

    return clients.filter((client) => {
      if (
        search &&
        !(
          client.name.toLowerCase().includes(search) ||
          client.email.toLowerCase().includes(search) ||
          client.company.toLowerCase().includes(search) ||
          client.phone.toLowerCase().includes(search)
        )
      ) {
        return false;
      }

      if (statuses && !statuses.has(client.status)) {
        return false;
      }

      if (sources && !sources.has(client.source)) {
        return false;
      }

      if (company && !client.company.toLowerCase().includes(company)) {
        return false;
      }

      return true;
    });
  }

  private applySort(clients: Client[], filters?: ClientFilterDto): Client[] {
    if (!filters?.sortBy) {
      return clients;
    }

    const direction = filters.sortDirection === 'desc' ? -1 : 1;
    const sorted = [...clients];

    sorted.sort((a, b) => {
      if (filters.sortBy === 'name') {
        return a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }) * direction;
      }

      if (filters.sortBy === 'status') {
        return (STATUS_ORDER[a.status] - STATUS_ORDER[b.status]) * direction;
      }

      const dateA = Date.parse(a.createdAt) || 0;
      const dateB = Date.parse(b.createdAt) || 0;
      return (dateA - dateB) * direction;
    });

    return sorted;
  }

  async findById(id: string): Promise<Client> {
    await this.delay();
    const client = this.getData().find((client) => client.id === id);
    if (!client) throw new Error('Client not found');
    return client;
  }

  async findByEmail(email: string): Promise<Client> {
    await this.delay();
    const normalized = email.trim().toLowerCase();
    const client = this.getData().find((client) => client.email.toLowerCase() === normalized);
    if (!client) throw new Error('Client not found');
    return client;
  }

  async findAll(filters?: ClientFilterDto): Promise<PaginatedResult<Client>> {
    await this.delay();
    const filtered = this.applyFilters(this.getData(), filters);
    const sorted = this.applySort(filtered, filters);
    const total = sorted.length;

    const hasPagination = filters?.page !== undefined || filters?.limit !== undefined;
    const limit =
      filters?.limit !== undefined && filters.limit > 0
        ? Math.floor(filters.limit)
        : hasPagination
          ? 10
          : total;
    const totalPages = limit > 0 ? Math.ceil(total / limit) : 0;
    const page = filters?.page !== undefined && filters.page > 0 ? Math.floor(filters.page) : 1;

    const start = (page - 1) * limit;
    const items = limit > 0 ? sorted.slice(start, start + limit) : [];

    return {
      items,
      total,
      page,
      limit,
      totalPages,
    };
  }

  async exists(id: string): Promise<boolean> {
    await this.delay();
    return this.getData().some((client) => client.id === id);
  }

  async count(filters?: ClientFilterDto): Promise<number> {
    await this.delay();
    return this.applyFilters(this.getData(), filters).length;
  }

  private normalizeNotes(notes?: CreateClientNoteDto[]): ClientNote[] {
    if (!notes) {
      return [];
    }

    const now = new Date().toISOString();
    return notes.map((note) => ({
      ...note,
      id: note.id ?? crypto.randomUUID(),
      createdAt: note.createdAt ?? now,
    }));
  }

  private normalizeOpportunities(
    opportunities?: CreateClientOpportunityDto[],
  ): ClientOpportunity[] | undefined {
    if (!opportunities) {
      return undefined;
    }

    return opportunities.map((opp) => ({
      ...opp,
      id: opp.id ?? crypto.randomUUID(),
    }));
  }

  async create(data: CreateClientDto): Promise<Client> {
    await this.delay();
    const clients = this.getData();
    const newClient: Client = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: data.createdAt || new Date().toISOString(),
      notes: this.normalizeNotes(data.notes),
      opportunities: this.normalizeOpportunities(data.opportunities),
    };

    this.setData([...clients, newClient]);
    return newClient;
  }

  async update(id: string, data: UpdateClientDTO): Promise<Client> {
    await this.delay();
    const clients = this.getData();
    const index = clients.findIndex((client) => client.id === id);

    if (index === -1) {
      throw new Error(`Client with id "${id}" not found`);
    }

    const existing = clients[index];
    const updatedClient: Client = {
      ...existing,
      ...data,
      id,
      createdAt: existing.createdAt,
      notes: data.notes !== undefined ? this.normalizeNotes(data.notes) : existing.notes,
      opportunities:
        data.opportunities !== undefined
          ? this.normalizeOpportunities(data.opportunities)
          : existing.opportunities,
    };

    const nextClients = [...clients];
    nextClients[index] = updatedClient;
    this.setData(nextClients);

    return updatedClient;
  }

  async delete(id: string): Promise<void> {
    await this.delay();
    const clients = this.getData();
    const remaining = clients.filter((client) => client.id !== id);

    if (remaining.length !== clients.length) {
      this.setData(remaining);
    }
  }

  async deleteMany(ids: string[]): Promise<void> {
    await this.delay();
    if (ids.length === 0) {
      return;
    }

    const idSet = new Set(ids);
    const clients = this.getData();
    const remaining = clients.filter((client) => !idSet.has(client.id));

    if (remaining.length !== clients.length) {
      this.setData(remaining);
    }
  }
}
