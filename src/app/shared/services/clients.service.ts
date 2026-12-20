// src/app/shared/services/clients.service.ts
import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';        // ✅ même dossier
import { Client } from '../models/client.model';             // ✅ import du modèle

@Injectable({ providedIn: 'root' })
export class ClientsService {
  private supabase = inject(SupabaseService).supabase;

  readonly clients = signal<Client[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  async list(): Promise<Client[]> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const { data, error } = await this.supabase
        .from('clients')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      this.clients.set(data ?? []);
      return data ?? [];
    } catch (e: any) {
      this.error.set(e?.message ?? 'Erreur chargement clients');
      return [];
    } finally {
      this.loading.set(false);
    }
  }

  async getById(id: string): Promise<Client | null> {
    const { data, error } = await this.supabase
      .from('clients').select('*').eq('id', id).single();
    if (error) throw error;
    return data as Client;
  }

  async create(payload: Client): Promise<Client> {
    const { data, error } = await this.supabase
      .from('clients').insert([payload]).select().single();
    if (error) throw error;
    return data as Client;
  }

  async update(id: string, payload: Partial<Client>): Promise<Client> {
    const { data, error } = await this.supabase
      .from('clients')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id).select().single();
    if (error) throw error;
    return data as Client;
  }

  async remove(id: string): Promise<void> {
    const { error } = await this.supabase
      .from('clients').delete().eq('id', id);
    if (error) throw error;
  }
}