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

@Injectable({ providedIn: 'root' })
export class BienVisitesService {

  private supabase = inject(SupabaseService).supabase;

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
    const end   = `${year + 1}-01-01T00:00:00.000Z`;

    const { data, error } = await this.supabase
      .from('bien_visites_terrain')
      .select('date_visite')
      .gte('date_visite', start)
      .lt('date_visite', end);
    if (error) throw error;

    const months = ['Jan','Fév','Mar','Avr','Mai','Juin','Juil','Août','Sep','Oct','Nov','Déc'];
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

  async create(visite: Partial<VisiteTerrain>): Promise<VisiteTerrain> {
    const { data, error } = await this.supabase
      .from('bien_visites_terrain')
      .insert(visite)
      .select()
      .single();
    if (error) throw error;

    this.sendEmail(data.id!, 'confirmation').catch(e =>
      console.warn('[VisiteTerrain] confirmation email failed:', e)
    );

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

  private async sendEmail(visiteId: number, type: 'confirmation' | 'reminder'): Promise<void> {
    const { error } = await this.supabase.functions.invoke('send-visite-email', {
      body: { visite_id: visiteId, type }
    });
    if (error) throw error;
  }
}