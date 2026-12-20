// src/app/shared/services/transactions.service.ts
import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';
import {
  Transaction, CreateTransactionDto, CategorieComptable
} from '../models/transaction.model';

@Injectable({ providedIn: 'root' })
export class TransactionsService {
  private supabase = inject(SupabaseService).supabase;

  readonly transactions = signal<Transaction[]>([]);
  readonly categories = signal<CategorieComptable[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  async list(): Promise<Transaction[]> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const { data, error } = await this.supabase
        .from('transactions')
        .select(`
          *,
          bien:biens(id, title, city, status),
          client:clients(id, nom, prenom, email, telephone)
        `)
        .order('date_transaction', { ascending: false });

      if (error) throw error;
      this.transactions.set((data ?? []) as Transaction[]);
      return data ?? [];
    } catch (e: any) {
      this.error.set(e?.message ?? 'Erreur chargement transactions');
      return [];
    } finally {
      this.loading.set(false);
    }
  }

  async create(payload: CreateTransactionDto): Promise<Transaction> {
    const { data, error } = await this.supabase
      .from('transactions')
      .insert([payload])
      .select()
      .single();

    if (error) throw error;
    return data as Transaction;
  }

  async update(id: string, payload: Partial<CreateTransactionDto>): Promise<Transaction> {
    const { data, error } = await this.supabase
      .from('transactions')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as Transaction;
  }

  async remove(id: string): Promise<void> {
    const { error } = await this.supabase
      .from('transactions')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  async listCategories(): Promise<CategorieComptable[]> {
    const { data, error } = await this.supabase
      .from('categories_comptables')
      .select('*')
      .order('ordre', { ascending: true });

    if (error) throw error;
    this.categories.set(data ?? []);
    return data ?? [];
  }
}