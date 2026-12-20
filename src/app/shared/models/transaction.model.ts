// src/app/shared/models/transaction.model.ts
import { Bien } from './bien.model';
import { Client } from './client.model';

export type TransactionType = 'REVENU' | 'DEPENSE';
export type TransactionStatut = 'PAYE' | 'EN_ATTENTE' | 'EN_RETARD' | 'ANNULE';
export type ModePaiement = 'ESPECES' | 'VIREMENT' | 'CHEQUE' | 'MOBILE_MONEY' | 'CARTE';

export const LABELS_TYPE: Record<TransactionType, string> = {
  REVENU: 'Revenu',
  DEPENSE: 'Dépense',
};

export const LABELS_STATUT: Record<TransactionStatut, string> = {
  PAYE: 'Payé',
  EN_ATTENTE: 'En attente',
  EN_RETARD: 'En retard',
  ANNULE: 'Annulé',
};

export const LABELS_MODE: Record<ModePaiement, string> = {
  ESPECES: 'Espèces',
  VIREMENT: 'Virement',
  CHEQUE: 'Chèque',
  MOBILE_MONEY: 'Mobile Money',
  CARTE: 'Carte',
};

export interface Transaction {
  id?: string;
  type: TransactionType;
  categorie: string;
  amount_gnf: number;
  description?: string;
  date_transaction: string;
  bien_id?: number | null;
  client_id?: string | null;
  projet_id?: string | null;
  statut: TransactionStatut;
  mode_paiement?: ModePaiement | null;
  reference?: string | null;
  note?: string | null;
  created_at?: string;
  updated_at?: string;

  bien?: Pick<Bien, 'id' | 'title' | 'city' | 'status'> | null;
  client?: Pick<Client, 'id' | 'nom' | 'prenom' | 'email' | 'telephone'> | null;
}

export type CreateTransactionDto = Omit<Transaction,
  'id' | 'created_at' | 'updated_at' | 'bien' | 'client'>;

export interface CategorieComptable {
  id: string;
  label: string;
  type: TransactionType;
  color: string;
  icon?: string;
  ordre?: number;
}