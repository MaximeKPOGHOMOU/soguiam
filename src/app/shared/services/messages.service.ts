// src/app/shared/services/messages.service.ts
import { Injectable, inject, signal } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { Message, CreateMessageDto } from '../models/message.model';

@Injectable({ providedIn: 'root' })
export class MessagesService {
  private supabase = inject(SupabaseService).supabase;

  readonly messages = signal<Message[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  /**
   * ✅ Envoi d'un message depuis le formulaire vitrine (public)
   */
  async send(payload: CreateMessageDto): Promise<Message> {
    const { data, error } = await this.supabase
      .from('messages')
      .insert([{
        nom: payload.nom.trim(),
        email: payload.email?.trim() || null,
        telephone: payload.telephone?.trim() || null,
        message: payload.message.trim(),
        bien_id: payload.bien_id ?? null,
        lu: false
      }])
      .select()
      .single();

    if (error) throw error;
    return data as Message;
  }

  /**
   * ✅ Derniers messages (dashboard admin)
   */
  async listRecent(limit = 5): Promise<Message[]> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const { data, error } = await this.supabase
        .from('messages')
        .select('*, bien:biens(id, title, city)')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      this.messages.set(data ?? []);
      return data ?? [];
    } catch (e: any) {
      this.error.set(e?.message ?? 'Erreur chargement messages');
      return [];
    } finally {
      this.loading.set(false);
    }
  }

  async markAsRead(id: string): Promise<void> {
    const { error } = await this.supabase
      .from('messages')
      .update({ lu: true })
      .eq('id', id);

    if (error) throw error;
  }

  async countUnread(): Promise<number> {
    const { count, error } = await this.supabase
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .eq('lu', false);

    if (error) return 0;
    return count ?? 0;
  }
}