// src/app/features/admin/comptabilite/transactions-list/transactions-list.ts
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TransactionsService } from '../../../../shared/services/transactions.service';
import { ToastService } from '../../../../shared/services/toasts.service';
import { TransactionForm } from '../transaction-form/transaction-form';
import {
  Transaction, LABELS_TYPE, LABELS_STATUT, LABELS_MODE,
  TransactionType, TransactionStatut
} from '../../../../shared/models/transaction.model';

@Component({
  selector: 'app-transactions-list',
  standalone: true,
  imports: [CommonModule, FormsModule, TransactionForm],
  templateUrl: './transactions-list.html',
  styleUrl: './transactions-list.scss'
})
export class TransactionsListComponent implements OnInit {

  private transactionsService = inject(TransactionsService);
  private toast = inject(ToastService);

  readonly transactions = this.transactionsService.transactions;
  readonly loading = this.transactionsService.loading;
  readonly error = this.transactionsService.error;

  readonly LABELS_TYPE = LABELS_TYPE;
  readonly LABELS_STATUT = LABELS_STATUT;
  readonly LABELS_MODE = LABELS_MODE;

  // ✅ Filtres
  readonly filterType = signal<TransactionType | 'all'>('all');
  readonly filterStatut = signal<TransactionStatut | 'all'>('all');
  readonly search = signal('');

  // ✅ Modale
  readonly showForm = signal(false);
  readonly transactionToEdit = signal<Transaction | null>(null);
  readonly deletingId = signal<string | null>(null);

  // ✅ Liste filtrée
  readonly filtered = computed<Transaction[]>(() => {
    const type = this.filterType();
    const statut = this.filterStatut();
    const q = this.search().trim().toLowerCase();

    return this.transactions().filter((t: Transaction) => {
      if (type !== 'all' && t.type !== type) return false;
      if (statut !== 'all' && t.statut !== statut) return false;

      if (!q) return true;

      return (
        (t.categorie ?? '').toLowerCase().includes(q) ||
        (t.description ?? '').toLowerCase().includes(q) ||
        (t.reference ?? '').toLowerCase().includes(q) ||
        (t.bien?.title ?? '').toLowerCase().includes(q) ||
        (t.client?.nom ?? '').toLowerCase().includes(q) ||
        (t.client?.prenom ?? '').toLowerCase().includes(q)
      );
    });
  });

  // ✅ Stats filtrées
  readonly stats = computed(() => {
    const list = this.filtered();
    const revenus = list
      .filter((t: Transaction) => t.type === 'REVENU')
      .reduce((s, t) => s + Number(t.amount_gnf ?? 0), 0);
    const depenses = list
      .filter((t: Transaction) => t.type === 'DEPENSE')
      .reduce((s, t) => s + Number(t.amount_gnf ?? 0), 0);

    return {
      revenus,
      depenses,
      benefice: revenus - depenses,
      count: list.length
    };
  });

  async ngOnInit(): Promise<void> {
    await this.transactionsService.list();
  }

  // ============================================================
  // FILTRES
  // ============================================================
  onSearch(e: Event): void {
    this.search.set((e.target as HTMLInputElement).value);
  }

  setType(type: TransactionType | 'all'): void {
    this.filterType.set(type);
  }

  setStatut(statut: TransactionStatut | 'all'): void {
    this.filterStatut.set(statut);
  }

  // ============================================================
  // MODALE
  // ============================================================
  openCreate(): void {
    this.transactionToEdit.set(null);
    this.showForm.set(true);
  }

  openEdit(t: Transaction): void {
    this.transactionToEdit.set(t);
    this.showForm.set(true);
  }

  onFormClosed(): void {
    this.showForm.set(false);
    this.transactionToEdit.set(null);
  }

  async onTransactionSaved(t: Transaction): Promise<void> {
    const wasEdit = !!this.transactionToEdit();
    await this.transactionsService.list();
    this.showForm.set(false);
    this.transactionToEdit.set(null);

    // ✅ Toast de confirmation
    if (wasEdit) {
      this.toast.show(
        'Transaction modifiée',
        `"${t.description || t.categorie}" a été mise à jour.`,
        'success'
      );
    } else {
      this.toast.show(
        'Transaction ajoutée !',
        `"${t.description || t.categorie}" a été enregistrée.`,
        'success'
      );
    }
  }

  // ============================================================
  // SUPPRIMER
  // ============================================================
  async onDelete(t: Transaction): Promise<void> {
    if (!t.id) return;
    if (!confirm(`Supprimer la transaction "${t.description || t.categorie}" ?`)) return;

    this.deletingId.set(t.id);

    try {
      await this.transactionsService.remove(t.id);
      this.transactions.update((list: Transaction[]) =>
        list.filter((x: Transaction) => x.id !== t.id)
      );
      // ✅ Toast de succès
      this.toast.show(
        'Transaction supprimée',
        `"${t.description || t.categorie}" a été retirée.`,
        'success'
      );
    } catch (e: any) {
      // ✅ Toast d'erreur (au lieu d'alert)
      this.toast.show('Erreur', e?.message ?? 'Suppression impossible.', 'error');
    } finally {
      this.deletingId.set(null);
    }
  }
}