import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { ClientStatus } from '@/app/features/clients/models/client.model';

@Component({
  selector: 'app-status-badge',
  imports: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <span
    class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ring-inset"
    [class]="statusStyles[status()]"
  >
    {{ status() }}
  </span>`,
})
export class StatusBadge {
  status = input<ClientStatus>('Lead');

  readonly statusStyles: Record<ClientStatus, string> = {
    Lead: 'bg-sky-500/15 text-sky-400 ring-sky-500/30',
    Contactado: 'bg-amber-500/15 text-amber-400 ring-amber-500/30',
    Negociación: 'bg-violet-500/15 text-violet-400 ring-violet-500/30',
    Cerrado: 'bg-emerald-500/15 text-emerald-400 ring-emerald-500/30',
  };
}
