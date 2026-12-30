import { AsyncPipe, CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { distinctUntilChanged, map, of, switchMap } from 'rxjs';
import type { Client, ClientStatus } from '@/app/features/clients/models/client.model';
import { StatusBadge } from '@/app/shared/components/status-badge/status-badge';
import { InitialsPipe } from '@/app/shared/pipes/initials.pipe';
import { GetClientByIdService, INITIAL_STATE } from '../../services/get-client-by-id.service';

@Component({
  selector: 'crm-client-detail',
  imports: [AsyncPipe, CurrencyPipe, DatePipe, InitialsPipe, RouterLink, StatusBadge],
  templateUrl: './client-detail.html',
  styleUrl: './client-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientDetailPage {
  private route = inject(ActivatedRoute);
  private service = inject(GetClientByIdService);

  readonly clientId$ = this.route.paramMap.pipe(
    map((params) => params.get('id')),
    distinctUntilChanged(),
  );

  readonly state$ = this.clientId$.pipe(
    switchMap((id) => {
      if (id === null) return of({ ...INITIAL_STATE, loading: false });

      return this.service.execute(id);
    }),
  );

  readonly stages: ClientStatus[] = ['Lead', 'Contactado', 'Negociación', 'Cerrado'];

  readonly statusStyles: Record<
    ClientStatus,
    { avatar: string; text: string; activeStage: string; passedStage: string; hoverStage: string }
  > = {
    Lead: {
      avatar: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
      text: 'text-sky-400',
      activeStage: 'border-sky-500 bg-sky-500/20 font-semibold text-sky-200 ring-1 ring-sky-500/40',
      passedStage: 'border-sky-500/30 bg-sky-500/10 font-medium text-sky-300',
      hoverStage: 'hover:border-sky-500/40 hover:text-sky-300',
    },
    Contactado: {
      avatar: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      text: 'text-amber-400',
      activeStage:
        'border-amber-500 bg-amber-500/20 font-semibold text-amber-200 ring-1 ring-amber-500/40',
      passedStage: 'border-amber-500/30 bg-amber-500/10 font-medium text-amber-300',
      hoverStage: 'hover:border-amber-500/40 hover:text-amber-300',
    },
    Negociación: {
      avatar: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
      text: 'text-violet-400',
      activeStage:
        'border-violet-500 bg-violet-500/20 font-semibold text-violet-200 ring-1 ring-violet-500/40',
      passedStage: 'border-violet-500/30 bg-violet-500/10 font-medium text-violet-300',
      hoverStage: 'hover:border-violet-500/40 hover:text-violet-300',
    },
    Cerrado: {
      avatar: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      text: 'text-emerald-400',
      activeStage:
        'border-emerald-500 bg-emerald-500/20 font-semibold text-emerald-200 ring-1 ring-emerald-500/40',
      passedStage: 'border-emerald-500/30 bg-emerald-500/10 font-medium text-emerald-300',
      hoverStage: 'hover:border-emerald-500/40 hover:text-emerald-300',
    },
  };

  getStageClass(stage: ClientStatus, currentStatus: ClientStatus): string {
    const stageIndex = this.stages.indexOf(stage);
    const currentIndex = this.stages.indexOf(currentStatus);

    if (stageIndex === currentIndex) {
      return this.statusStyles[stage].activeStage;
    }

    if (stageIndex < currentIndex) {
      return this.statusStyles[stage].passedStage;
    }

    return `border-slate-800 bg-slate-950 font-medium text-slate-400 ${this.statusStyles[stage].hoverStage}`;
  }

  getTotalOpportunityValue(client: Client): number {
    if (client.opportunities?.length) {
      return client.opportunities.reduce((sum, opp) => sum + opp.value, 0);
    }

    return Number(client.oportunityValue) || 0;
  }

  getNextCloseDate(client: Client): string | null {
    const dates = (client.opportunities ?? [])
      .map((opp) => opp.expectedCloseDate)
      .filter((date): date is string => Boolean(date))
      .sort((a, b) => Date.parse(a) - Date.parse(b));

    return dates[0] ?? null;
  }
}
