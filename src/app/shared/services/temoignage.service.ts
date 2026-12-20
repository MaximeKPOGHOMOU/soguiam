// src/app/shared/services/temoignage.service.ts
import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';

export interface TemoignageRow {
  id: string;
  name: string;
  role?: string | null;
  message: string;
  rating?: number | null;
  publie?: boolean;
  created_at?: string;
}

export interface TemoignageView {
  id: string;
  name: string;
  role: string;
  message: string;
  rating: number;
  avatarInitials: string;
}

@Injectable({ providedIn: 'root' })
export class TemoignagesService {
  private supabase = inject(SupabaseService).supabase;

  async listPublished(): Promise<TemoignageView[]> {
    const { data, error } = await this.supabase
      .from('temoignages')
      .select('id, name, role, message, rating, publie, created_at')
      .eq('publie', true)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return (data ?? []).map((t: TemoignageRow) => this.toView(t));
  }

  async create(payload: {
    name: string;
    role?: string;
    message: string;
    rating?: number;
  }): Promise<TemoignageView> {
    const rating = Math.max(1, Math.min(5, Math.round(payload.rating ?? 1)));

    const { data, error } = await this.supabase
      .from('temoignages')
      .insert({
        name: payload.name,
        role: payload.role ?? null,
        message: payload.message,
        rating,
        publie: true
      })
      .select()
      .single();

    if (error) throw error;
    return this.toView(data as TemoignageRow);
  }

  private toView(t: TemoignageRow): TemoignageView {
    return {
      id: t.id,
      name: t.name ?? 'Anonyme',
      role: t.role ?? '',
      message: t.message ?? '',
      rating: Math.max(1, Math.min(5, Number(t.rating ?? 1))),
      avatarInitials: this.initials(t.name ?? 'A')
    };
  }

  private initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(w => w.charAt(0).toUpperCase())
      .join('');
  }
}