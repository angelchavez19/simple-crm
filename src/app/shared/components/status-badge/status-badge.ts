import { Component, input } from '@angular/core';
import type { ClientStatus } from '@/app/features/clients/models/client.model';

@Component({
  selector: 'app-status-badge',
  imports: [],
  template: `
  <span
    class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ring-inset"
    [class]="statusStyles[status()].badge"
  >
    {{ status() }}
  </span>`,
})
export class StatusBadge {
  status = input<ClientStatus>('Lead');

  readonly statusStyles: Record<ClientStatus, { avatar: string; badge: string }> = {
    Lead: {
      avatar: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
      badge: 'bg-sky-500/15 text-sky-400 ring-sky-500/30',
    },
    Contactado: {
      avatar: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      badge: 'bg-amber-500/15 text-amber-400 ring-amber-500/30',
    },
    Negociación: {
      avatar: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
      badge: 'bg-violet-500/15 text-violet-400 ring-violet-500/30',
    },
    Cerrado: {
      avatar: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      badge: 'bg-emerald-500/15 text-emerald-400 ring-emerald-500/30',
    },
  };
}
