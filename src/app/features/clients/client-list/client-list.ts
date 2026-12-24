import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe } from '@angular/common';

import { InitialsPipe } from '@/core/pipes/initials.pipe';

import { mockClients } from '@/core/data/mock-clients';

@Component({
  selector: 'crm-client-list',
  imports: [CurrencyPipe, DatePipe, InitialsPipe, RouterLink],
  templateUrl: './client-list.html',
  styleUrl: './client-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientListPage {
  clients = mockClients;
  results = mockClients.length;
}
