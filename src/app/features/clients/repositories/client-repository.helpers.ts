import type { PaginatedResult } from '@/app/shared/types/paginated-result';
import type { Client, ClientNote, ClientOpportunity, ClientStatus } from '../models/client.model';
import type {
  ClientFilterDto,
  CreateClientNoteDto,
  CreateClientOpportunityDto,
} from './client.repository';

const STATUS_ORDER: Record<ClientStatus, number> = {
  Lead: 0,
  Contactado: 1,
  Negociación: 2,
  Cerrado: 3,
};

export function applyClientFilters(clients: Client[], filters?: ClientFilterDto): Client[] {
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

export function applyClientSort(clients: Client[], filters?: ClientFilterDto): Client[] {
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

export function paginateClients(
  clients: Client[],
  filters?: ClientFilterDto,
): PaginatedResult<Client> {
  const total = clients.length;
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
  const items = limit > 0 ? clients.slice(start, start + limit) : [];

  return {
    items,
    total,
    page,
    limit,
    totalPages,
  };
}

export function normalizeClientNotes(notes?: CreateClientNoteDto[]): ClientNote[] {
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

export function normalizeClientOpportunities(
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
