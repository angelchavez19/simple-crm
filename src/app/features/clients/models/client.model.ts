export type ClientStatus = 'Lead' | 'Contactado' | 'Negociación' | 'Cerrado';

export type ClientSource = 'Web' | 'Linkedin' | 'Referido' | 'Otro';

export interface ClientNote {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

export interface ClientOpportunity {
  id: string;
  title: string;
  value: number;
  status: ClientStatus;
  expectedCloseDate?: string;
  probability?: number;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  role?: string;
  status: ClientStatus;
  oportunityValue: string;
  source: ClientSource;
  notes: ClientNote[];
  createdAt: string;
  opportunities?: ClientOpportunity[];
}
