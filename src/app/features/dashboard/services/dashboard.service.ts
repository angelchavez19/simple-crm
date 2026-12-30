import { Injectable, inject } from '@angular/core';
import { catchError, defer, map, type Observable, of, startWith, switchMap } from 'rxjs';
import { StorageModeService } from '@/app/core/services/storage-mode.service';
import type { Client, ClientStatus } from '@/app/features/clients/models/client.model';
import { CLIENT_REPOSITORY } from '@/app/features/clients/repositories/client.repository';

export interface PipelineStageSummary {
  status: ClientStatus;
  count: number;
  value: number;
  percentage: number;
}

export interface TopOpportunityItem {
  id: string;
  clientId: string;
  clientName: string;
  company: string;
  title: string;
  value: number;
  status: ClientStatus;
}

export interface DashboardSummary {
  totalClients: number;
  recentClientsCount: number;
  activeOpportunitiesCount: number;
  activePipelineValue: number;
  negotiationCount: number;
  negotiationValue: number;
  closedCount: number;
  conversionRate: number;
  pipeline: PipelineStageSummary[];
  topOpportunities: TopOpportunityItem[];
  recentClients: Client[];
}

export interface DashboardState {
  data: DashboardSummary | null;
  loading: boolean;
  error: boolean;
}

const INITIAL_DASHBOARD_STATE: DashboardState = {
  data: null,
  loading: true,
  error: false,
};

const PIPELINE_STAGES: ClientStatus[] = ['Lead', 'Contactado', 'Negociación', 'Cerrado'];
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly repository = inject(CLIENT_REPOSITORY);
  private readonly storageMode = inject(StorageModeService);

  getSummary(): Observable<DashboardState> {
    return this.storageMode.mode$.pipe(
      switchMap(() =>
        defer(() => this.repository.findAll({ sortBy: 'date', sortDirection: 'desc' })).pipe(
          map(({ items }) => ({
            data: this.buildSummary(items),
            loading: false,
            error: false,
          })),
          startWith(INITIAL_DASHBOARD_STATE),
          catchError(() =>
            of({
              data: null,
              loading: false,
              error: true,
            }),
          ),
        ),
      ),
    );
  }

  private getClientValue(client: Client): number {
    if (client.opportunities?.length) {
      return client.opportunities.reduce((sum, opp) => sum + opp.value, 0);
    }

    return Number(client.oportunityValue) || 0;
  }

  private buildSummary(clients: Client[]): DashboardSummary {
    const totalClients = clients.length;
    const cutoffTime = Date.now() - THIRTY_DAYS_MS;

    let recentClientsCount = 0;
    let activeOpportunitiesCount = 0;
    let activePipelineValue = 0;
    let negotiationCount = 0;
    let negotiationValue = 0;
    let closedCount = 0;

    const stageStats = new Map<ClientStatus, { count: number; value: number }>(
      PIPELINE_STAGES.map((status) => [status, { count: 0, value: 0 }]),
    );

    const allOpportunities: TopOpportunityItem[] = [];

    for (const client of clients) {
      const createdTime = Date.parse(client.createdAt);
      if (!Number.isNaN(createdTime) && createdTime >= cutoffTime) {
        recentClientsCount++;
      }

      const clientValue = this.getClientValue(client);
      const stageEntry = stageStats.get(client.status);
      if (stageEntry) {
        stageEntry.count++;
        stageEntry.value += clientValue;
      }

      if (client.status === 'Negociación') {
        negotiationCount++;
        negotiationValue += clientValue;
      } else if (client.status === 'Cerrado') {
        closedCount++;
      }

      if (client.opportunities?.length) {
        for (const opp of client.opportunities) {
          if (opp.status !== 'Cerrado') {
            activeOpportunitiesCount++;
            activePipelineValue += opp.value;
          }

          allOpportunities.push({
            id: opp.id,
            clientId: client.id,
            clientName: client.name,
            company: client.company,
            title: opp.title,
            value: opp.value,
            status: opp.status,
          });
        }
      } else if (clientValue > 0) {
        if (client.status !== 'Cerrado') {
          activeOpportunitiesCount++;
          activePipelineValue += clientValue;
        }

        allOpportunities.push({
          id: client.id,
          clientId: client.id,
          clientName: client.name,
          company: client.company,
          title: `Oportunidad - ${client.company}`,
          value: clientValue,
          status: client.status,
        });
      }
    }

    const conversionRate = totalClients > 0 ? Math.round((closedCount / totalClients) * 100) : 0;

    const pipeline: PipelineStageSummary[] = PIPELINE_STAGES.map((status) => {
      const entry = stageStats.get(status) ?? { count: 0, value: 0 };
      return {
        status,
        count: entry.count,
        value: entry.value,
        percentage: totalClients > 0 ? Math.round((entry.count / totalClients) * 100) : 0,
      };
    });

    const topOpportunities = allOpportunities.sort((a, b) => b.value - a.value).slice(0, 4);

    return {
      totalClients,
      recentClientsCount,
      activeOpportunitiesCount,
      activePipelineValue,
      negotiationCount,
      negotiationValue,
      closedCount,
      conversionRate,
      pipeline,
      topOpportunities,
      recentClients: clients.slice(0, 5),
    };
  }
}
