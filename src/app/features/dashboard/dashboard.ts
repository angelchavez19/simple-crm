import { AsyncPipe, CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Client, ClientStatus } from '@/app/features/clients/models/client.model';
import { StatusBadge } from '@/app/shared/components/status-badge/status-badge';
import { DashboardService } from './services/dashboard.service';

@Component({
  selector: 'crm-dashboard',
  imports: [AsyncPipe, CurrencyPipe, DatePipe, RouterLink, StatusBadge],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage {
  private readonly dashboardService = inject(DashboardService);

  readonly state$ = this.dashboardService.getSummary();

  readonly stageBarColor: Record<ClientStatus, string> = {
    Lead: 'bg-sky-500',
    Contactado: 'bg-amber-500',
    Negociación: 'bg-violet-500',
    Cerrado: 'bg-emerald-500',
  };

  readonly stageTextColor: Record<ClientStatus, string> = {
    Lead: 'text-sky-400',
    Contactado: 'text-amber-400',
    Negociación: 'text-violet-400',
    Cerrado: 'text-emerald-400',
  };

  getClientValue(client: Client): number {
    if (client.opportunities?.length) {
      return client.opportunities.reduce((sum, opp) => sum + opp.value, 0);
    }

    return Number(client.oportunityValue) || 0;
  }
}
