import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';
import {
  Bien, BienType, BienStatus, PublicationStatus,
  CreateBienDto, UpdateBienDto
} from '../models/bien.model';

@Injectable({ providedIn: 'root' })
export class BienService {
  private supabase = inject(SupabaseService).supabase;

  // ============================================================
  // 1. LISTES
  // ============================================================

  /** Espace admin : TOUS les biens (DRAFT + PUBLISHED) */
  async list(): Promise<Bien[]> {
    const { data, error } = await this.supabase
      .from('biens')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erreur lors de la récupération des biens:', error);
      return [];
    }
    return (data ?? []).map(row => this.mapRow(row));
  }

  /** Vitrine : uniquement les biens PUBLISHED */
  async listPublished(): Promise<Bien[]> {
    const { data, error } = await this.supabase
      .from('biens')
      .select('*')
      .eq('publication_status', 'PUBLISHED')
      .order('published_at', { ascending: false });

    if (error) {
      console.error('Erreur lors de la récupération des biens publiés:', error);
      return [];
    }
    return (data ?? []).map(row => this.mapRow(row));
  }

  /** Récupérer un bien par ID */
  async getById(id: number): Promise<Bien | null> {
    const { data, error } = await this.supabase
      .from('biens')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error(`Erreur lors de la récupération du bien #${id}:`, error);
      return null;
    }
    return this.mapRow(data);
  }

  // ============================================================
  // 2. UPLOAD FICHIERS
  // ============================================================

async uploadFile(file: File, bucket: string): Promise<string | null> {
  if (!file || !file.type) {
    throw new Error('Fichier invalide ou type MIME inconnu.');
  }

  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');

  if (bucket === 'biens-photos' && !isImage) {
    throw new Error(`Ce fichier n'est pas une image : ${file.name}`);
  }

  if (bucket === 'biens-videos' && !isVideo) {
    throw new Error(`Ce fichier n'est pas une vidéo : ${file.name}`);
  }

  const fileExt = file.name.split('.').pop()?.toLowerCase() || 'bin';
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;

  const { error } = await this.supabase.storage
    .from(bucket)
    .upload(fileName, file, {
      contentType: file.type,
      upsert: false
    });

  if (error) {
    console.error('Erreur upload:', error);
    throw error;
  }

  const { data } = this.supabase.storage
    .from(bucket)
    .getPublicUrl(fileName);

  return data.publicUrl;
}


  // ============================================================
  // 3. CRÉATION
  // ============================================================

  async create(bien: CreateBienDto): Promise<Bien | null> {
    const payload = this.toDb(bien);

    // Champs gérés automatiquement
    payload.favorite = false;
    payload.photos = ((bien.photoUrls?.length ?? 0) + 1);
    if (payload.publication_status === 'PUBLISHED') {
      payload.published_at = new Date().toISOString();
    }

    const { data, error } = await this.supabase
      .from('biens')
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error('Erreur lors de la création:', error);
      return null;
    }
    return this.mapRow(data);
  }

  // ============================================================
  // 4. MISE À JOUR
  // ============================================================

  async update(id: number, bien: UpdateBienDto): Promise<Bien | null> {
    const payload = this.toDb(bien);
    // Si on publie, on met à jour published_at
    if (payload.publication_status === 'PUBLISHED') {
      payload.published_at = new Date().toISOString();
    }

    const { data, error } = await this.supabase
      .from('biens')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Erreur lors de la mise à jour:', error);
      return null;
    }
    return this.mapRow(data);
  }

  // ============================================================
  // 5. SUPPRESSION
  // ============================================================

  async delete(id: number): Promise<void> {
    const { error } = await this.supabase
      .from('biens')
      .delete()
      .eq('id', id);

    if (error) {
      console.error(`Erreur lors de la suppression du bien #${id}:`, error);
      throw error;
    }
  }

  // ============================================================
  // 6. WORKFLOW PUBLICATION
  // ============================================================

  /** Publier un bien (visible sur la vitrine) */
async publish(id: number): Promise<Bien | null> {
  // 1. Récupérer le bien actuel
  const current = await this.getById(id);
  if (!current) return null;

  // 2. Déterminer le nouveau statut
  const newStatus: BienStatus =
    current.status === 'VENDU' ? 'A_VENDRE' :
    current.status === 'LOUE'  ? 'A_LOUER'  :
    current.status;  // A_VENDRE ou A_LOUER → inchangé

  // 3. Mettre à jour publication + statut
  return this.update(id, {
    publicationStatus: 'PUBLISHED',
    status: newStatus,
  });
}

  /** Dépublier un bien (masqué de la vitrine) */
  async unpublish(id: number): Promise<Bien | null> {
    return this.update(id, { publicationStatus: 'DRAFT' });
  }

  // ============================================================
  // 7. FAVORIS
  // ============================================================

  async updateFavorite(id: number, favorite: boolean): Promise<void> {
    const { error } = await this.supabase
      .from('biens')
      .update({ favorite })
      .eq('id', id);

    if (error) throw error;
  }

  // ============================================================
  // 8. MAPPERS (DB snake_case ↔ TS camelCase)
  // ============================================================

  /** Convertit une ligne Supabase en objet Bien */
  private mapRow(row: any): Bien {
    return {
      id: row.id,
      title: row.title,
      city: row.city,

      // ⬇️ CHAMPS OBLIGATOIRES
      typeBien: (row.type_bien ?? 'TERRAIN') as BienType,
      publicationStatus: (row.publication_status ?? 'DRAFT') as PublicationStatus,

      surfaceM2: row.surface_m2,
      priceGnf: row.price_gnf,
      imageUrl: row.image_url,
      imageAlt: row.image_alt ?? '',
      photos: row.photos ?? 0,
      photoUrls: row.photo_urls ?? [],
      videoUrls: row.video_urls ?? [],
      latitude: row.latitude,
      longitude: row.longitude,
      status: row.status as BienStatus,
      favorite: row.favorite ?? false,
      rayonM: row.rayon_m ?? undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      publishedAt: row.published_at ?? null,

      // ⬇️ CHAMPS SPÉCIFIQUES (optionnels)
      nbChambres: row.nb_chambres ?? undefined,
      nbSallesBain: row.nb_salles_bain ?? undefined,
      nbSalons: row.nb_salons ?? undefined,
      nbEtages: row.nb_etages ?? undefined,
      etage: row.etage ?? undefined,
      meuble: row.meuble ?? undefined,
      parking: row.parking ?? undefined,
      piscine: row.piscine ?? undefined,
      climatisation: row.climatisation ?? undefined,
      titreFoncier: row.titre_foncier ?? undefined,
      nbPieces: row.nb_pieces ?? undefined,
    };
  }

  /** Convertit un DTO TS en payload Supabase (snake_case) */
  private toDb(dto: CreateBienDto | UpdateBienDto): any {
    const payload: any = {};

    if (dto.title !== undefined)               payload.title = dto.title;
    if (dto.city !== undefined)                payload.city = dto.city;
    if (dto.typeBien !== undefined)            payload.type_bien = dto.typeBien;
    if (dto.publicationStatus !== undefined)   payload.publication_status = dto.publicationStatus;
    if (dto.surfaceM2 !== undefined)           payload.surface_m2 = dto.surfaceM2;
    if (dto.priceGnf !== undefined)            payload.price_gnf = dto.priceGnf;
    if (dto.imageUrl !== undefined)            payload.image_url = dto.imageUrl;
    if (dto.imageAlt !== undefined)            payload.image_alt = dto.imageAlt;
    if (dto.photoUrls !== undefined)           payload.photo_urls = dto.photoUrls;
    if (dto.videoUrls !== undefined)           payload.video_urls = dto.videoUrls;
    if (dto.latitude !== undefined)            payload.latitude = dto.latitude;
    if (dto.longitude !== undefined)           payload.longitude = dto.longitude;
    if (dto.status !== undefined)              payload.status = dto.status;
    if (dto.rayonM !== undefined)              payload.rayon_m = dto.rayonM;
    // Champs spécifiques
    if (dto.nbChambres !== undefined)          payload.nb_chambres = dto.nbChambres;
    if (dto.nbSallesBain !== undefined)        payload.nb_salles_bain = dto.nbSallesBain;
    if (dto.nbSalons !== undefined)            payload.nb_salons = dto.nbSalons;
    if (dto.nbEtages !== undefined)            payload.nb_etages = dto.nbEtages;
    if (dto.etage !== undefined)               payload.etage = dto.etage;
    if (dto.meuble !== undefined)              payload.meuble = dto.meuble;
    if (dto.parking !== undefined)             payload.parking = dto.parking;
    if (dto.piscine !== undefined)             payload.piscine = dto.piscine;
    if (dto.climatisation !== undefined)       payload.climatisation = dto.climatisation;
    if (dto.titreFoncier !== undefined)        payload.titre_foncier = dto.titreFoncier;
    if (dto.nbPieces !== undefined)            payload.nb_pieces = dto.nbPieces;

    return payload;
  }
}