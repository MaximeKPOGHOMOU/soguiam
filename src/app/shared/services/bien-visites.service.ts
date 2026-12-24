// src/app/shared/services/bien-visites.service.ts
import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';

export type VisiteStatut = 'PLANIFIEE' | 'REALISEE' | 'ANNULEE' | 'REPORTEE';
export type VisiteResultat = 'INTERESSE' | 'PAS_INTERESSE' | 'OFFRE' | 'VENTE' | null;

export interface VisiteTerrain {
  id?: number;
  bien_id: number;
  client_id?: string | null;
  client_nom?: string | null;
  client_email?: string | null;
  client_tel?: string | null;
  agent_id?: string | null;
  date_visite: string;
  statut: VisiteStatut;
  resultat?: VisiteResultat;
  notes?: string | null;
  confirmation_sent_at?: string | null;
  reminder_sent_at?: string | null;
  created_at?: string;
  updated_at?: string;
  bien?: any;
  client?: any;
}

export interface EmailSendResult {
  sent?: boolean;
  skipped?: boolean;
  reason?: string;
  to?: string;
  subject?: string;
  resend_id?: string | null;
  error?: string;
  details?: string;
}

@Injectable({ providedIn: 'root' })
export class BienVisitesService {
  private supabase = inject(SupabaseService).supabase;

  // ============================================================
  // LISTES
  // ============================================================

  async list(): Promise<VisiteTerrain[]> {
    const { data, error } = await this.supabase
      .from('bien_visites_terrain')
      .select(`
        *,
        bien:biens(id, title, city, image_url, price_gnf, status),
        client:clients(id, nom, email, telephone)
      `)
      .order('date_visite', { ascending: false });
    if (error) throw error;
    return data ?? [];
  }

  async listByMonth(year: number): Promise<{ label: string; total: number }[]> {
    const start = `${year}-01-01T00:00:00.000Z`;
    const end = `${year + 1}-01-01T00:00:00.000Z`;

    const { data, error } = await this.supabase
      .from('bien_visites_terrain')
      .select('date_visite')
      .gte('date_visite', start)
      .lt('date_visite', end);
    if (error) throw error;

    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
    const counts = new Array(12).fill(0);
    (data ?? []).forEach((v: any) => {
      const d = new Date(v.date_visite);
      if (d.getFullYear() === year) counts[d.getMonth()]++;
    });

    return months.map((label, i) => ({ label, total: counts[i] }));
  }

  async upcoming(days = 7): Promise<VisiteTerrain[]> {
    const now = new Date().toISOString();
    const future = new Date(Date.now() + days * 86400000).toISOString();

    const { data, error } = await this.supabase
      .from('bien_visites_terrain')
      .select(`
        *,
        bien:biens(id, title, city),
        client:clients(id, nom, email, telephone)
      `)
      .eq('statut', 'PLANIFIEE')
      .gte('date_visite', now)
      .lte('date_visite', future)
      .order('date_visite', { ascending: true });
    if (error) throw error;
    return data ?? [];
  }

  // ============================================================
  // CRUD
  // ============================================================

  /**
   * Crée une visite. L'email de confirmation est envoyé en arrière-plan
   * (fire-and-forget) — il n'empêche jamais la création.
   */
  async create(visite: Partial<VisiteTerrain>): Promise<VisiteTerrain> {
    const { data, error } = await this.supabase
      .from('bien_visites_terrain')
      .insert(visite)
      .select()
      .single();
    if (error) throw error;

    // Envoi de la confirmation en arrière-plan (non bloquant)
    if (data?.id) {
      this.sendEmail(data.id, 'confirmation')
        .then((res) => {
          if (res.sent) {
            console.info(`[Visites] 📧 Confirmation envoyée à ${res.to}`);
          } else if (res.skipped) {
            console.info(`[Visites] ↷ Confirmation ignorée (${res.reason})`);
          } else {
            console.warn(`[Visites] ✗ Confirmation échouée:`, res.error ?? res.details);
          }
        })
        .catch((e) => console.warn('[Visites] confirmation email exception:', e));
    }

    return data;
  }

  async update(id: number, patch: Partial<VisiteTerrain>): Promise<VisiteTerrain> {
    const { data, error } = await this.supabase
      .from('bien_visites_terrain')
      .update(patch)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async delete(id: number): Promise<void> {
    const { error } = await this.supabase
      .from('bien_visites_terrain')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }

  // ============================================================
  // EMAILS
  // ============================================================

  /**
   * Envoie un email de confirmation ou de rappel.
   * Retourne toujours un résultat (ne throw jamais) pour permettre
   * un fallback silencieux côté UI.
   */
  async sendEmail(
    visiteId: number,
    type: 'confirmation' | 'reminder'
  ): Promise<EmailSendResult> {
    try {
      const { data, error } = await this.supabase.functions.invoke('send-visite-email', {
        body: { visite_id: visiteId, type },
      });

      if (error) {
        return { error: error.message ?? 'unknown' };
      }

      return (data as EmailSendResult) ?? {};
    } catch (e: any) {
      return { error: e?.message ?? 'unknown' };
    }
  }

  /** Raccourci pour renvoyer manuellement un rappel */
  async sendReminder(visiteId: number): Promise<EmailSendResult> {
    return this.sendEmail(visiteId, 'reminder');
  }

  /** Raccourci pour renvoyer manuellement une confirmation */
  async sendConfirmation(visiteId: number): Promise<EmailSendResult> {
    return this.sendEmail(visiteId, 'confirmation');
  }
}