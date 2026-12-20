// src/app/features/admin/comptabilite/transaction-form/transaction-form.ts
import {
  Component, Input, Output, EventEmitter,
  OnChanges, SimpleChanges, OnInit, inject,
  ChangeDetectionStrategy, ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TransactionsService } from '../../../../shared/services/transactions.service';
import { SupabaseService } from '../../../../shared/services/supabase.service';
import {
  Transaction, CreateTransactionDto,
  LABELS_TYPE, LABELS_STATUT, LABELS_MODE,
  TransactionType, TransactionStatut, ModePaiement, CategorieComptable
} from '../../../../shared/models/transaction.model';

@Component({
  selector: 'app-transaction-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './transaction-form.html',
  styleUrl: './transaction-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TransactionForm implements OnInit, OnChanges {

  @Input() isVisible = false;
  @Input() transactionToEdit: Transaction | null = null;

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<Transaction>();

  private transactionsService = inject(TransactionsService);
  private supabase = inject(SupabaseService).supabase;
  private cdr = inject(ChangeDetectorRef);

  readonly LABELS_TYPE = LABELS_TYPE;
  readonly LABELS_STATUT = LABELS_STATUT;
  readonly LABELS_MODE = LABELS_MODE;

  readonly types: TransactionType[] = ['REVENU', 'DEPENSE'];
  readonly statuts: TransactionStatut[] = ['PAYE', 'EN_ATTENTE', 'EN_RETARD', 'ANNULE'];
  readonly modes: ModePaiement[] = ['ESPECES', 'VIREMENT', 'CHEQUE', 'MOBILE_MONEY', 'CARTE'];

  saving = false;
  formMessage = '';

  categories: CategorieComptable[] = [];
  biens: any[] = [];
  clients: any[] = [];

  form: CreateTransactionDto = this.emptyForm();

  get isEditMode(): boolean {
    return !!this.transactionToEdit;
  }

  get filteredCategories(): CategorieComptable[] {
    return this.categories.filter(c => c.type === this.form.type);
  }

  async ngOnInit(): Promise<void> {
    try {
      this.categories = await this.transactionsService.listCategories();

      const [biensRes, clientsRes] = await Promise.all([
        this.supabase.from('biens').select('id, title, city').order('title'),
        this.supabase.from('clients').select('id, nom, prenom').order('nom')
      ]);

      this.biens = biensRes.data ?? [];
      this.clients = clientsRes.data ?? [];

      this.cdr.markForCheck();
    } catch (e) {
      console.error('Erreur chargement données:', e);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isVisible'] && this.isVisible) {
      if (this.transactionToEdit) {
        this.fillFromTransaction(this.transactionToEdit);
      } else {
        this.resetForm();
      }
    }

    if (changes['transactionToEdit'] && this.isVisible) {
      if (this.transactionToEdit) {
        this.fillFromTransaction(this.transactionToEdit);
      } else {
        this.resetForm();
      }
    }
  }

  private emptyForm(): CreateTransactionDto {
    return {
      type: 'REVENU',
      categorie: '',
      amount_gnf: 0,
      description: '',
      date_transaction: new Date().toISOString().split('T')[0],
      bien_id: null,
      client_id: null,
      projet_id: null,
      statut: 'PAYE',
      mode_paiement: null,
      reference: null,
      note: null
    };
  }

  private fillFromTransaction(t: Transaction): void {
    this.form = {
      type: t.type,
      categorie: t.categorie ?? '',
      amount_gnf: t.amount_gnf ?? 0,
      description: t.description ?? '',
      date_transaction: t.date_transaction ?? new Date().toISOString().split('T')[0],
      bien_id: t.bien_id ?? null,
      client_id: t.client_id ?? null,
      projet_id: t.projet_id ?? null,
      statut: t.statut ?? 'PAYE',
      mode_paiement: t.mode_paiement ?? null,
      reference: t.reference ?? null,
      note: t.note ?? null
    };

    this.formMessage = '';
    this.cdr.markForCheck();
  }

  private resetForm(): void {
    this.form = this.emptyForm();
    this.formMessage = '';
    this.cdr.markForCheck();
  }

  onTypeChange(): void {
    this.form.categorie = '';
    this.cdr.markForCheck();
  }

  async onSubmit(): Promise<void> {
    if (!this.form.categorie) {
      this.formMessage = 'Veuillez sélectionner une catégorie.';
      this.cdr.markForCheck();
      return;
    }

    if (!this.form.amount_gnf || this.form.amount_gnf <= 0) {
      this.formMessage = 'Le montant doit être supérieur à 0.';
      this.cdr.markForCheck();
      return;
    }

    if (!this.form.date_transaction) {
      this.formMessage = 'Veuillez indiquer une date.';
      this.cdr.markForCheck();
      return;
    }

    this.saving = true;
    this.formMessage = '';
    this.cdr.markForCheck();

    try {
      const payload: CreateTransactionDto = {
        type: this.form.type,
        categorie: this.form.categorie,
        amount_gnf: Number(this.form.amount_gnf),
        description: this.form.description?.trim() || undefined,
        date_transaction: this.form.date_transaction,
        bien_id: this.form.bien_id || null,
        client_id: this.form.client_id || null,
        projet_id: this.form.projet_id || null,
        statut: this.form.statut,
        mode_paiement: this.form.mode_paiement || null,
        reference: this.form.reference?.trim() || null,
        note: this.form.note?.trim() || null
      };

      let result: Transaction;

      if (this.isEditMode && this.transactionToEdit?.id) {
        result = await this.transactionsService.update(this.transactionToEdit.id, payload);
      } else {
        result = await this.transactionsService.create(payload);
      }

      this.saved.emit(result);
      this.close();

    } catch (e: any) {
      console.error(e);
      this.formMessage = e?.message ?? 'Erreur lors de l\'enregistrement.';
    } finally {
      this.saving = false;
      this.cdr.markForCheck();
    }
  }

  close(): void {
    this.closed.emit();
    this.transactionToEdit = null;
  }
}