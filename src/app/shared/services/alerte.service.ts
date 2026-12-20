import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

export interface AlerteInput {
  nom_complet: string;
  email: string;
  telephone?: string | null;
  zone?: string | null;
  type_bien?: string | null;
  budget?: string | null;
}

@Injectable({ providedIn: 'root' })
export class AlerteService {
  private supabase: SupabaseClient = createClient(
    environment.supabaseUrl,
    environment.supabaseKey          // ⬅️ corrigé ici
  );

  async create(input: AlerteInput): Promise<void> {
    const { error } = await this.supabase
      .from('alerts')
      .insert({
        nom_complet: input.nom_complet.trim(),
        email: input.email.trim().toLowerCase(),
        telephone: input.telephone?.trim() || null,
        zone: input.zone || null,
        type_bien: input.type_bien || null,
        budget: input.budget || null,
      });

    if (error) throw error;
  }
}