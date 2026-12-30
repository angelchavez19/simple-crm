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

const DB_NAME = 'simple-crm-db';
const DB_VERSION = 1;
const CLIENTS_STORE = 'clients';
const META_STORE = 'meta';
const SEEDED_KEY = 'clients_seeded';

@Injectable()
export class IndexedDbClientAdapter implements ClientRepository {
  private readonly delayMs = 350;
  private dbPromise: Promise<IDBDatabase> | null = null;

  private delay(): Promise<void> {
    if (this.delayMs <= 0) {
      return Promise.resolve();
    }

    return new Promise((resolve) => setTimeout(resolve, this.delayMs));
  }

  private requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
    });
  }

  private transactionComplete(tx: IDBTransaction): Promise<void> {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
    });
  }

  private openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains(CLIENTS_STORE)) {
          const store = db.createObjectStore(CLIENTS_STORE, { keyPath: 'id' });
          store.createIndex('email', 'email', { unique: false });
          store.createIndex('status', 'status', { unique: false });
        }

        if (!db.objectStoreNames.contains(META_STORE)) {
          db.createObjectStore(META_STORE, { keyPath: 'key' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
    });
  }

  private async ensureSeeded(db: IDBDatabase): Promise<void> {
    const readTx = db.transaction(META_STORE, 'readonly');
    const seededRecord = await this.requestToPromise<{ key: string; value: boolean } | undefined>(
      readTx.objectStore(META_STORE).get(SEEDED_KEY),
    );

    if (seededRecord?.value) {
      return;
    }

    const writeTx = db.transaction([CLIENTS_STORE, META_STORE], 'readwrite');
    const clientsStore = writeTx.objectStore(CLIENTS_STORE);
    const metaStore = writeTx.objectStore(META_STORE);

    for (const client of mockClients) {
      clientsStore.put(client);
    }
    metaStore.put({ key: SEEDED_KEY, value: true });

    await this.transactionComplete(writeTx);
  }

  private getDb(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = this.openDatabase()
        .then(async (db) => {
          await this.ensureSeeded(db);
          return db;
        })
        .catch((error) => {
          this.dbPromise = null;
          throw error;
        });
    }

    return this.dbPromise;
  }

  private async getAllClients(): Promise<Client[]> {
    const db = await this.getDb();
    const tx = db.transaction(CLIENTS_STORE, 'readonly');
    return this.requestToPromise<Client[]>(tx.objectStore(CLIENTS_STORE).getAll());
  }

  async findById(id: string): Promise<Client> {
    await this.delay();
    const db = await this.getDb();
    const tx = db.transaction(CLIENTS_STORE, 'readonly');
    const client = await this.requestToPromise<Client | undefined>(
      tx.objectStore(CLIENTS_STORE).get(id),
    );

    if (!client) {
      throw new Error('Client not found');
    }

    return client;
  }

  async findByEmail(email: string): Promise<Client> {
    await this.delay();
    const normalized = email.trim().toLowerCase();
    const clients = await this.getAllClients();
    const client = clients.find((item) => item.email.toLowerCase() === normalized);

    if (!client) {
      throw new Error('Client not found');
    }

    return client;
  }

  async findAll(filters?: ClientFilterDto): Promise<PaginatedResult<Client>> {
    await this.delay();
    const clients = await this.getAllClients();
    const filtered = applyClientFilters(clients, filters);
    const sorted = applyClientSort(filtered, filters);
    return paginateClients(sorted, filters);
  }

  async exists(id: string): Promise<boolean> {
    await this.delay();
    const db = await this.getDb();
    const tx = db.transaction(CLIENTS_STORE, 'readonly');
    const key = await this.requestToPromise<IDBValidKey | undefined>(
      tx.objectStore(CLIENTS_STORE).getKey(id),
    );
    return key !== undefined;
  }

  async count(filters?: ClientFilterDto): Promise<number> {
    await this.delay();
    if (!filters) {
      const db = await this.getDb();
      const tx = db.transaction(CLIENTS_STORE, 'readonly');
      return this.requestToPromise<number>(tx.objectStore(CLIENTS_STORE).count());
    }

    const clients = await this.getAllClients();
    return applyClientFilters(clients, filters).length;
  }

  async create(data: CreateClientDto): Promise<Client> {
    await this.delay();
    const db = await this.getDb();
    const newClient: Client = {
      ...data,
      id: crypto.randomUUID(),
      createdAt: data.createdAt || new Date().toISOString(),
      notes: normalizeClientNotes(data.notes),
      opportunities: normalizeClientOpportunities(data.opportunities),
    };

    const tx = db.transaction(CLIENTS_STORE, 'readwrite');
    tx.objectStore(CLIENTS_STORE).add(newClient);
    await this.transactionComplete(tx);

    return newClient;
  }

  async update(id: string, data: UpdateClientDTO): Promise<Client> {
    await this.delay();
    const db = await this.getDb();
    const tx = db.transaction(CLIENTS_STORE, 'readwrite');
    const store = tx.objectStore(CLIENTS_STORE);

    const existing = await this.requestToPromise<Client | undefined>(store.get(id));
    if (!existing) {
      throw new Error(`Client with id "${id}" not found`);
    }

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

    store.put(updatedClient);
    await this.transactionComplete(tx);

    return updatedClient;
  }

  async delete(id: string): Promise<void> {
    await this.delay();
    const db = await this.getDb();
    const tx = db.transaction(CLIENTS_STORE, 'readwrite');
    tx.objectStore(CLIENTS_STORE).delete(id);
    await this.transactionComplete(tx);
  }

  async deleteMany(ids: string[]): Promise<void> {
    await this.delay();
    if (ids.length === 0) {
      return;
    }

    const db = await this.getDb();
    const tx = db.transaction(CLIENTS_STORE, 'readwrite');
    const store = tx.objectStore(CLIENTS_STORE);

    for (const id of ids) {
      store.delete(id);
    }

    await this.transactionComplete(tx);
  }
}
