import { Injectable, inject } from '@angular/core';
import { StorageModeService } from '@/app/core/services/storage-mode.service';
import type { PaginatedResult } from '@/app/shared/types/paginated-result';
import type { Client } from '../models/client.model';
import type {
  ClientFilterDto,
  ClientRepository,
  CreateClientDto,
  UpdateClientDTO,
} from './client.repository';
import { IndexedDbClientAdapter } from './indexeddb.client.repository';
import { LocalStorageClientAdapter } from './localstorage.client.repository';

@Injectable()
export class SwitchableClientRepository implements ClientRepository {
  private readonly storageMode = inject(StorageModeService);
  private readonly localStorageAdapter = inject(LocalStorageClientAdapter);
  private readonly indexedDbAdapter = inject(IndexedDbClientAdapter);

  private get activeAdapter(): ClientRepository {
    return this.storageMode.currentMode === 'indexedDb'
      ? this.indexedDbAdapter
      : this.localStorageAdapter;
  }

  findById(id: string): Promise<Client> {
    return this.activeAdapter.findById(id);
  }

  findByEmail(email: string): Promise<Client> {
    return this.activeAdapter.findByEmail(email);
  }

  findAll(filters?: ClientFilterDto): Promise<PaginatedResult<Client>> {
    return this.activeAdapter.findAll(filters);
  }

  exists(id: string): Promise<boolean> {
    return this.activeAdapter.exists(id);
  }

  count(filters?: ClientFilterDto): Promise<number> {
    return this.activeAdapter.count(filters);
  }

  create(data: CreateClientDto): Promise<Client> {
    return this.activeAdapter.create(data);
  }

  update(id: string, data: UpdateClientDTO): Promise<Client> {
    return this.activeAdapter.update(id, data);
  }

  delete(id: string): Promise<void> {
    return this.activeAdapter.delete(id);
  }

  deleteMany(ids: string[]): Promise<void> {
    return this.activeAdapter.deleteMany(ids);
  }
}
