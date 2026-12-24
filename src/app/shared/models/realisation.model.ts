// src/app/shared/models/realisation.model.ts

// ============================================================
// ENUMS / TYPES
// ============================================================
export type RealisationStatus = 'EN_COURS' | 'TERMINE' | 'A_VENIR';

export type RealisationCategory =
  | 'LOTISSEMENT'
  | 'AMENAGEMENT_FONCIER'
  | 'IMMEUBLE'
  | 'VILLA'
  | 'ZONE_INDUSTRIELLE'
  | 'ZONE_COMMERCIALE';

// ============================================================
// ENTITÉ PRINCIPALE (miroir exact de la table SQL)
// ============================================================
export interface Realisation {
  id: number;
  title: string;
  description: string | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
  slug: string | null;
  location: string | null;
  category: RealisationCategory | null;
  start_date: string | null;        // format ISO 'YYYY-MM-DD'
  completion_date: string | null;   // format ISO 'YYYY-MM-DD'
  status: RealisationStatus;
  cover_image: string | null;
  is_published: boolean;
}

// ============================================================
// DTO — création (champs obligatoires seulement)
// ============================================================
export interface CreateRealisationDto {
  title: string;
  description?: string | null;
  image_url?: string | null;
  slug?: string | null;
  location?: string | null;
  category?: RealisationCategory | null;
  start_date?: string | null;
  completion_date?: string | null;
  status?: RealisationStatus;
  cover_image?: string | null;
  is_published?: boolean;
}

// ============================================================
// DTO — mise à jour (tout optionnel)
// ============================================================
export type UpdateRealisationDto = Partial<CreateRealisationDto>;

// ============================================================
// FILTRES
// ============================================================
export type RealisationFilterStatut = RealisationStatus | 'ALL' | 'BROUILLON';

export interface RealisationFilters {
  statut?: RealisationFilterStatut;
  category?: RealisationCategory | null;
  search?: string;
  publishedOnly?: boolean;
}

// ============================================================
// LABELS / HELPERS (utilisables partout dans l'app)
// ============================================================
export const REALISATION_STATUS_LABELS: Record<RealisationStatus, string> = {
  EN_COURS: 'En cours',
  TERMINE:  'Terminé',
  A_VENIR:  'À venir'
};

export const REALISATION_CATEGORY_LABELS: Record<RealisationCategory, string> = {
  LOTISSEMENT:         'Lotissement',
  AMENAGEMENT_FONCIER: 'Aménagement foncier',
  IMMEUBLE:            'Immeuble',
  VILLA:               'Villa',
  ZONE_INDUSTRIELLE:   'Zone industrielle',
  ZONE_COMMERCIALE:    'Zone commerciale'
};

// Liste prête pour les <select>
export const REALISATION_CATEGORIES: { value: RealisationCategory; label: string }[] =
  (Object.keys(REALISATION_CATEGORY_LABELS) as RealisationCategory[])
    .map(value => ({ value, label: REALISATION_CATEGORY_LABELS[value] }));

export const REALISATION_STATUTS: { value: RealisationStatus; label: string }[] =
  (Object.keys(REALISATION_STATUS_LABELS) as RealisationStatus[])
    .map(value => ({ value, label: REALISATION_STATUS_LABELS[value] }));