import {
  Component, Input, Output, EventEmitter,
  OnChanges, SimpleChanges, OnDestroy, inject,
  ChangeDetectionStrategy, ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ClientsService } from '../../../../shared/services/clients.service';
import { Client } from '../../../../shared/models/client.model';

@Component({
  selector: 'app-client-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './client-form.html',
  styleUrl: './client-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ClientFormComponent implements OnChanges, OnDestroy {

  @Input() isVisible = false;
  @Input() clientToEdit: Client | null = null;

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<Client>();

  saving = false;
  formMessage = '';

  form: Client = this.emptyForm();

  private clientsService = inject(ClientsService);
  private cdr = inject(ChangeDetectorRef);

  get isEditMode(): boolean {
    return !!this.clientToEdit;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isVisible'] && this.isVisible) {
      if (this.clientToEdit) {
        this.fillFromClient(this.clientToEdit);
      } else {
        this.resetForm();
      }
    }

    if (changes['clientToEdit'] && this.isVisible) {
      if (this.clientToEdit) {
        this.fillFromClient(this.clientToEdit);
      } else {
        this.resetForm();
      }
    }
  }

  ngOnDestroy(): void {
    // Rien à nettoyer (pas de carte)
  }

  // ============================================================
  // FORMULAIRE VIDE
  // ============================================================

  private emptyForm(): Client {
    return {
      nom: '',
      prenom: '',
      email: '',
      telephone: '',
      adresse: '',
      ville: '',
      note: ''
    };
  }

  // ============================================================
  // CHARGER UN CLIENT À MODIFIER
  // ============================================================

  private fillFromClient(client: Client): void {
    this.form = {
      nom: client.nom ?? '',
      prenom: client.prenom ?? '',
      email: client.email ?? '',
      telephone: client.telephone ?? '',
      adresse: client.adresse ?? '',
      ville: client.ville ?? '',
      note: client.note ?? ''
    };

    this.formMessage = '';
    this.cdr.markForCheck();
  }

  // ============================================================
  // RÉINITIALISER
  // ============================================================

  private resetForm(): void {
    this.form = this.emptyForm();
    this.formMessage = '';
    this.cdr.markForCheck();
  }

  // ============================================================
  // ENREGISTREMENT
  // ============================================================

  async onSubmit(): Promise<void> {
    if (!this.form.nom || this.form.nom.trim().length < 2) {
      this.formMessage = 'Le nom est obligatoire (2 caractères minimum).';
      this.cdr.markForCheck();
      return;
    }

    this.saving = true;
    this.formMessage = '';
    this.cdr.markForCheck();

    try {
      const payload: Client = {
        nom: this.form.nom.trim(),
        prenom: this.form.prenom?.trim() || undefined,
        email: this.form.email?.trim() || undefined,
        telephone: this.form.telephone?.trim() || undefined,
        adresse: this.form.adresse?.trim() || undefined,
        ville: this.form.ville?.trim() || undefined,
        note: this.form.note?.trim() || undefined
      };

      let result: Client;

      if (this.isEditMode && this.clientToEdit?.id) {
        result = await this.clientsService.update(
          this.clientToEdit.id,
          payload
        );
      } else {
        result = await this.clientsService.create(payload);
      }

      this.saved.emit(result);
      this.close();

    } catch (err: any) {
      console.error(err);
      this.formMessage = err?.message ?? 'Erreur enregistrement.';

    } finally {
      this.saving = false;
      this.cdr.markForCheck();
    }
  }

  // ============================================================
  // FERMER
  // ============================================================

  close(): void {
    this.closed.emit();
    this.clientToEdit = null;
  }
}