// src/app/shared/services/realisations.service.ts
import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';
import {
  Realisation,
  CreateRealisationDto,
  UpdateRealisationDto,
  RealisationFilters,
  RealisationStatus,
  RealisationCategory,
  REALISATION_STATUS_LABELS,
  REALISATION_CATEGORY_LABELS
} from '../models/realisation.model';

@Injectable({ providedIn: 'root' })
export class RealisationsService {

  private supabase = inject(SupabaseService).supabase;
  private readonly TABLE = 'realisations';

  // ============================================================
  // CRUD
  // ============================================================

  /** Liste complète (admin) — tri par date de création desc */
  async list(filters?: RealisationFilters): Promise<Realisation[]> {
    let query = this.supabase
      .from(this.TABLE)
      .select('*')
      .order('created_at', { ascending: false });

    if (filters?.statut && filters.statut !== 'ALL') {
      if (filters.statut === 'BROUILLON') {
        query = query.eq('is_published', false);
      } else {
        query = query.eq('status', filters.statut);
      }
    }

    if (filters?.category) {
      query = query.eq('category', filters.category);
    }

    if (filters?.publishedOnly) {
      query = query.eq('is_published', true);
    }

    if (filters?.search) {
      const q = `%${filters.search.trim()}%`;
      query = query.or(`title.ilike.${q},slug.ilike.${q},location.ilike.${q}`);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as Realisation[];
  }

  /** Liste publique — uniquement publiées, tri par date de création desc */
  async listPublished(): Promise<Realisation[]> {
    const { data, error } = await this.supabase
      .from(this.TABLE)
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data ?? []) as Realisation[];
  }

  /** Récupère par id */
  async getById(id: number): Promise<Realisation | null> {
    const { data, error } = await this.supabase
      .from(this.TABLE)
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return (data as Realisation) ?? null;
  }

  /** Récupère par slug (page publique) */
  async getBySlug(slug: string): Promise<Realisation | null> {
    const { data, error } = await this.supabase
      .from(this.TABLE)
      .select('*')
      .eq('slug', slug)
      .eq('is_published', true)
      .maybeSingle();

    if (error) throw error;
    return (data as Realisation) ?? null;
  }

  /** Création */
  async create(dto: CreateRealisationDto): Promise<Realisation> {
    const payload = this.buildPayload(dto);
    const { data, error } = await this.supabase
      .from(this.TABLE)
      .insert(payload)
      .select('*')
      .single();

    if (error) throw error;
    return data as Realisation;
  }

  /** Mise à jour partielle */
  async update(id: number, dto: UpdateRealisationDto): Promise<Realisation> {
    const payload = this.buildPayload(dto, true);
    const { data, error } = await this.supabase
      .from(this.TABLE)
      .update(payload)
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw error;
    return data as Realisation;
  }

  /** Suppression */
  async delete(id: number): Promise<void> {
    const { error } = await this.supabase
      .from(this.TABLE)
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  // ============================================================
  // ACTIONS MÉTIER
  // ============================================================

  /** Publier / dépublier */
  async setPublished(id: number, isPublished: boolean): Promise<Realisation> {
    return this.update(id, { is_published: isPublished });
  }

  /** Changer le statut */
  async setStatus(id: number, status: RealisationStatus): Promise<Realisation> {
    return this.update(id, { status });
  }

  /** Changer la catégorie */
  async setCategory(id: number, category: RealisationCategory): Promise<Realisation> {
    return this.update(id, { category });
  }

  // ============================================================
  // STATS
  // ============================================================

  async getStats(): Promise<{
    total: number;
    published: number;
    draft: number;
    enCours: number;
    termine: number;
    aVenir: number;
  }> {
    const { data, error } = await this.supabase
      .from(this.TABLE)
      .select('status, is_published');

    if (error) throw error;

    const rows = (data ?? []) as { status: RealisationStatus; is_published: boolean }[];
    return {
      total:     rows.length,
      published: rows.filter(r => r.is_published).length,
      draft:     rows.filter(r => !r.is_published).length,
      enCours:   rows.filter(r => r.status === 'EN_COURS').length,
      termine:   rows.filter(r => r.status === 'TERMINE').length,
      aVenir:    rows.filter(r => r.status === 'A_VENIR').length
    };
  }

  // ============================================================
  // HELPERS
  // ============================================================

  /**
   * Construit le payload propre à envoyer à Supabase
   * - supprime les undefined
   * - transforme les chaînes vides en null (sauf champs requis)
   */
  private buildPayload(
    dto: CreateRealisationDto | UpdateRealisationDto,
    isUpdate = false
  ): Record<string, any> {
    const p: Record<string, any> = {};

    if (dto.title !== undefined) {
      p['title'] = dto.title.trim();
    }

    if (dto.description !== undefined) {
      p['description'] = dto.description?.trim() || null;
    }

    if (dto.image_url !== undefined) {
      p['image_url'] = dto.image_url?.trim() || null;
    }

    if (dto.slug !== undefined) {
      p['slug'] = dto.slug?.trim() || null;
    }

    if (dto.location !== undefined) {
      p['location'] = dto.location?.trim() || null;
    }

    if (dto.category !== undefined) {
      p['category'] = dto.category ?? 'LOTISSEMENT';
    }

    if (dto.start_date !== undefined) {
      p['start_date'] = dto.start_date || null;
    }

    if (dto.completion_date !== undefined) {
      p['completion_date'] = dto.completion_date || null;
    }

    if (dto.status !== undefined) {
      p['status'] = dto.status ?? 'EN_COURS';
    }

    if (dto.cover_image !== undefined) {
      p['cover_image'] = dto.cover_image?.trim() || null;
    }

    if (dto.is_published !== undefined) {
      p['is_published'] = dto.is_published;
    }

    // Auto-slug si création sans slug
    if (!isUpdate && !p['slug'] && p['title']) {
      p['slug'] = this.slugify(p['title']);
    }

    // updated_at automatique
    if (isUpdate) {
      p['updated_at'] = new Date().toISOString();
    }

    return p;
  }

  /** Slugify simple : accents retirés, espaces → tirets */
  slugify(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /** Vérifie si un slug existe déjà (utile avant save) */
  async slugExists(slug: string, excludeId?: number): Promise<boolean> {
    let query = this.supabase
      .from(this.TABLE)
      .select('id')
      .eq('slug', slug);

    if (excludeId) {
      query = query.neq('id', excludeId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data?.length ?? 0) > 0;
  }

  // ============================================================
  // HELPERS UI (labels)
  // ============================================================

  statutLabel(s: RealisationStatus): string {
    return REALISATION_STATUS_LABELS[s] ?? s;
  }

  categoryLabel(c: RealisationCategory | string | null): string {
    if (!c) return '—';
    return (REALISATION_CATEGORY_LABELS as Record<string, string>)[c] ?? c;
  }
  // src/app/shared/services/realisations.service.ts

// ============================================================
// UPLOAD D'IMAGES (Supabase Storage)
// ============================================================

private readonly BUCKET = 'realisations';

/**
 * Upload un fichier image et retourne l'URL publique
 * @param file Le fichier à uploader
 * @param folder Sous-dossier (ex: 'covers', 'images')
 */
async uploadImage(file: File, folder: 'covers' | 'images' = 'covers'): Promise<string> {
  // Validation
  if (!file.type.startsWith('image/')) {
    throw new Error('Le fichier doit être une image.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image trop volumineuse (max 5 Mo).');
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeName = file.name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40);

  const fileName = `${Date.now()}-${safeName}.${ext}`;
  const path = `${folder}/${fileName}`;

  const { error: uploadError } = await this.supabase.storage
    .from(this.BUCKET)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false
    });

  if (uploadError) throw uploadError;

  const { data } = this.supabase.storage
    .from(this.BUCKET)
    .getPublicUrl(path);

  return data.publicUrl;
}

/**
 * Supprime une image à partir de son URL publique
 */
async deleteImage(url: string): Promise<void> {
  const marker = `/${this.BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return; // pas une image de notre bucket

  const path = url.slice(idx + marker.length);
  const { error } = await this.supabase.storage
    .from(this.BUCKET)
    .remove([path]);

  if (error) throw error;
}
}