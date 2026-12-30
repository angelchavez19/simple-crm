import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BehaviorSubject, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import type { Client, ClientSource, ClientStatus } from '../../models/client.model';
import type {
  CreateClientDto,
  CreateClientNoteDto,
  CreateClientOpportunityDto,
  UpdateClientDTO,
} from '../../repositories/client.repository';
import { GetClientByIdService, INITIAL_STATE } from '../../services/get-client-by-id.service';
import { SaveClientService } from '../../services/save-client.service';

@Component({
  selector: 'crm-client-form',
  imports: [AsyncPipe, ReactiveFormsModule, RouterLink],
  templateUrl: './client-form.html',
  styleUrl: './client-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientFormPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly saveService = inject(SaveClientService);
  private readonly getClientByIdService = inject(GetClientByIdService);

  private initialClient: Client | null = null;
  readonly isSending$ = new BehaviorSubject(false);
  readonly submitError$ = new BehaviorSubject<string | null>(null);
  readonly noChangesNotice$ = new BehaviorSubject(false);

  readonly clientForm = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[+\d\s()-]{7,20}$/)],
    }),
    company: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    role: new FormControl('', { nonNullable: true }),
    status: new FormControl<ClientStatus>('Lead', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    opportunityValue: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0)],
    }),
    expectedCloseDate: new FormControl('', { nonNullable: true }),
    source: new FormControl<ClientSource | ''>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    notes: new FormControl('', { nonNullable: true }),
  });

  readonly clientId$ = this.route.paramMap.pipe(
    map((params) => params.get('id')),
    distinctUntilChanged(),
  );

  readonly state$ = this.clientId$.pipe(
    switchMap((id) => {
      this.submitError$.next(null);
      this.noChangesNotice$.next(false);

      if (id === null) {
        this.initialClient = null;
        this.clientForm.reset();
        return of({ ...INITIAL_STATE, loading: false });
      }

      return this.getClientByIdService.execute(id);
    }),
    tap(({ client }) => {
      if (client) {
        this.initialClient = client;
        this.clientForm.patchValue(
          {
            name: client.name,
            email: client.email,
            phone: client.phone,
            company: client.company,
            role: client.role ?? '',
            status: client.status,
            opportunityValue: Number(client.oportunityValue) || 0,
            expectedCloseDate: client.opportunities?.[0]?.expectedCloseDate ?? '',
            source: client.source,
            notes: client.notes.map((note) => note.content).join('\n\n'),
          },
          { emitEvent: false },
        );
        this.clientForm.markAsPristine();
        this.clientForm.markAsUntouched();
      }
    }),
  );

  constructor() {
    this.clientForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.noChangesNotice$.value) {
        this.noChangesNotice$.next(false);
      }
      if (this.submitError$.value) {
        this.submitError$.next(null);
      }
    });
  }

  hasError(controlName: keyof typeof this.clientForm.controls, error?: string): boolean {
    const control = this.clientForm.controls[controlName];
    if (!control.touched && !control.dirty) return false;

    return error ? control.hasError(error) : control.invalid;
  }

  private buildCreateDto(): CreateClientDto {
    const value = this.clientForm.getRawValue();
    const company = value.company.trim();
    const role = value.role.trim();
    const noteText = value.notes.trim();
    const expectedCloseDate = value.expectedCloseDate.trim();

    const notes: CreateClientNoteDto[] = noteText
      ? [{ title: 'Nota inicial', content: noteText }]
      : [];

    const opportunities: CreateClientOpportunityDto[] =
      value.opportunityValue > 0 || expectedCloseDate
        ? [
            {
              title: `Oportunidad - ${company}`,
              value: value.opportunityValue,
              status: value.status,
              ...(expectedCloseDate ? { expectedCloseDate } : {}),
            },
          ]
        : [];

    return {
      name: value.name.trim(),
      email: value.email.trim(),
      phone: value.phone.trim(),
      company,
      ...(role ? { role } : {}),
      status: value.status,
      oportunityValue: String(value.opportunityValue),
      source: value.source || 'Otro',
      notes,
      opportunities,
    };
  }

  private buildUpdateDto(initial: Client): UpdateClientDTO {
    const value = this.clientForm.getRawValue();
    const changes: UpdateClientDTO = {};

    const name = value.name.trim();
    if (name !== initial.name) {
      changes.name = name;
    }

    const email = value.email.trim();
    if (email !== initial.email) {
      changes.email = email;
    }

    const phone = value.phone.trim();
    if (phone !== initial.phone) {
      changes.phone = phone;
    }

    const company = value.company.trim();
    if (company !== initial.company) {
      changes.company = company;
    }

    const role = value.role.trim();
    if (role !== (initial.role ?? '')) {
      changes.role = role || undefined;
    }

    if (value.status !== initial.status) {
      changes.status = value.status;
    }

    const oportunityValue = String(value.opportunityValue);
    if (oportunityValue !== initial.oportunityValue) {
      changes.oportunityValue = oportunityValue;
    }

    if (value.source && value.source !== initial.source) {
      changes.source = value.source;
    }

    const initialNotesText = initial.notes.map((note) => note.content).join('\n\n');
    const noteText = value.notes.trim();
    if (noteText !== initialNotesText) {
      const existingNote = initial.notes[0];
      changes.notes = noteText
        ? [
            existingNote
              ? { ...existingNote, content: noteText }
              : { title: 'Nota', content: noteText },
          ]
        : [];
    }

    const existingOpps = initial.opportunities ?? [];
    const initialCloseDate = existingOpps[0]?.expectedCloseDate ?? '';
    const expectedCloseDate = value.expectedCloseDate.trim();
    const closeDateChanged = expectedCloseDate !== initialCloseDate;
    const opportunityChanged =
      closeDateChanged ||
      (existingOpps.length > 0 &&
        (changes.oportunityValue !== undefined || changes.status !== undefined));

    if (opportunityChanged) {
      if (existingOpps.length > 0) {
        const [firstOpp, ...restOpps] = existingOpps;
        const updatedFirst: CreateClientOpportunityDto = {
          ...firstOpp,
          value: value.opportunityValue,
          status: value.status,
          expectedCloseDate: expectedCloseDate || undefined,
        };
        changes.opportunities = [updatedFirst, ...restOpps];
      } else if (expectedCloseDate) {
        changes.opportunities = [
          {
            title: `Oportunidad - ${company}`,
            value: value.opportunityValue,
            status: value.status,
            expectedCloseDate,
          },
        ];
      }
    }

    return changes;
  }

  async onSubmit(): Promise<void> {
    this.submitError$.next(null);
    this.noChangesNotice$.next(false);

    if (this.clientForm.invalid) {
      this.clientForm.markAllAsTouched();
      return;
    }

    if (this.isSending$.value) return;

    const id = this.route.snapshot.paramMap.get('id');

    if (id && this.initialClient) {
      const changes = this.buildUpdateDto(this.initialClient);
      if (Object.keys(changes).length === 0) {
        this.noChangesNotice$.next(true);
        return;
      }

      this.isSending$.next(true);
      try {
        await this.saveService.edit(id, changes);
        await this.router.navigate(['/clients', id]);
      } catch {
        this.submitError$.next('No se pudieron guardar los cambios. Intenta nuevamente.');
      } finally {
        this.isSending$.next(false);
      }
      return;
    }

    this.isSending$.next(true);
    try {
      const created = await this.saveService.create(this.buildCreateDto());
      await this.router.navigate(['/clients', created.id]);
    } catch {
      this.submitError$.next('No se pudo crear el cliente. Intenta nuevamente.');
    } finally {
      this.isSending$.next(false);
    }
  }
}
