import { Injectable, inject } from '@angular/core';
import type { Client } from '../models/client.model';
import {
  CLIENT_REPOSITORY,
  type CreateClientDto,
  type UpdateClientDTO,
} from '../repositories/client.repository';
import { GetClientsService } from './get-clients.service';

@Injectable({ providedIn: 'root' })
export class SaveClientService {
  private readonly repository = inject(CLIENT_REPOSITORY);
  private readonly getClientsService = inject(GetClientsService);

  async create(data: CreateClientDto): Promise<Client> {
    const client = await this.repository.create(data);
    this.getClientsService.refresh();
    return client;
  }

  async edit(id: string, data: UpdateClientDTO): Promise<Client> {
    const client = await this.repository.update(id, data);
    this.getClientsService.refresh();
    return client;
  }
}
