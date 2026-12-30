import { Injectable } from '@angular/core';
import { mockClients } from '@/app/mocks/mock-clients';
import type { PaginatedResult } from '@/app/shared/types/paginated-result';
import type { Client } from '../models/client.model';
import type {
  ClientFilterDto,
  ClientRepository,
  CreateClientDto,
  UpdateClientDTO,
} from './client.repository';
import {
  applyClientFilters,
  applyClientSort,
  normalizeClientNotes,
  normalizeClientOpportunities,
  paginateClients,
} from './client-repository.helpers';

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
    const filtered = applyClientFilters(this.getData(), filters);
    const sorted = applyClientSort(filtered, filters);
    return paginateClients(sorted, filters);
  }

  async exists(id: string): Promise<boolean> {
    await this.delay();
    return this.getData().some((client) => client.id === id);
  }

  async count(filters?: ClientFilterDto): Promise<number> {
    await this.delay();
    return applyClientFilters(this.getData(), filters).length;
  }

  async create(data: CreateClientDto): Promise<Client> {
    await this.delay();
    const clients = this.getData();
    const newClient: Client = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: data.createdAt || new Date().toISOString(),
      notes: normalizeClientNotes(data.notes),
      opportunities: normalizeClientOpportunities(data.opportunities),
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
      notes: data.notes !== undefined ? normalizeClientNotes(data.notes) : existing.notes,
      opportunities:
        data.opportunities !== undefined
          ? normalizeClientOpportunities(data.opportunities)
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
