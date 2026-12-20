export type BienStatus = 'A_VENDRE' | 'A_LOUER' | 'VENDU' | 'LOUE';
export type PublicationStatus = 'DRAFT' | 'PUBLISHED';
export type BienType = 'TERRAIN' | 'APPARTEMENT' | 'MAISON' | 'VILLA' | 'BUREAU' | 'MAGASIN';

export interface Bien {
  id: number;
  title: string;
  city: string;
  typeBien: BienType;

  surfaceM2: number;
  priceGnf: number;

  imageUrl: string;
  imageAlt: string;
  photos: number;
  photoUrls?: string[];
  videoUrls?: { src: string; thumb?: string }[];

  latitude?: number;
  longitude?: number;

  status: BienStatus;
  publicationStatus: PublicationStatus;
  favorite: boolean;

  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string | null;

  nbChambres?: number;
  nbSallesBain?: number;
  nbSalons?: number;
  nbEtages?: number;
  etage?: number;
  meuble?: boolean;
  rayonM?: number;
  parking?: boolean;
  piscine?: boolean;
  climatisation?: boolean;
  titreFoncier?: string;
  nbPieces?: number;
}

export interface CreateBienDto extends Omit<Bien,
  'id' | 'photos' | 'favorite' | 'createdAt' | 'updatedAt' | 'publishedAt'> {}

export type UpdateBienDto = Partial<CreateBienDto>;

export const LABELS_TYPE: Record<BienType, string> = {
  TERRAIN: 'Terrain',
  APPARTEMENT: 'Appartement',
  MAISON: 'Maison',
  VILLA: 'Villa',
  BUREAU: 'Bureau',
  MAGASIN: 'Magasin',
};

export const LABELS_STATUS: Record<BienStatus, string> = {
  A_VENDRE: 'À vendre',
  A_LOUER: 'À louer',
  VENDU: 'Vendu',
  LOUE: 'Loué',
};