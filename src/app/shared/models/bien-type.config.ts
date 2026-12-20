// src/app/shared/models/bien-type.config.ts
import { BienType } from './bien.model';

export type ChampType = 'number' | 'boolean' | 'text';

export interface ChampConfig {
  key: string;
  label: string;
  type: ChampType;
  placeholder?: string;
  min?: number;
}

export const CHAMPS_PAR_TYPE: Record<BienType, ChampConfig[]> = {
  TERRAIN: [
    { key: 'titreFoncier', label: 'Titre foncier', type: 'text', placeholder: 'Ex: TF-2024-1234' },
  ],
  APPARTEMENT: [
    { key: 'nbChambres',    label: 'Nombre de chambres', type: 'number', min: 1 },
    { key: 'nbSallesBain',  label: 'Salles de bain',     type: 'number', min: 1 },
    { key: 'nbSalons',      label: 'Salons',             type: 'number', min: 0 },
    { key: 'etage',         label: 'Étage',              type: 'number', min: 0 },
    { key: 'meuble',        label: 'Meublé',             type: 'boolean' },
    { key: 'parking',       label: 'Parking',            type: 'boolean' },
    { key: 'climatisation', label: 'Climatisation',      type: 'boolean' },
  ],
  MAISON: [
    { key: 'nbChambres',    label: 'Nombre de chambres', type: 'number', min: 1 },
    { key: 'nbSallesBain',  label: 'Salles de bain',     type: 'number', min: 1 },
    { key: 'nbSalons',      label: 'Salons',             type: 'number', min: 0 },
    { key: 'nbEtages',      label: "Nombre d'étages",    type: 'number', min: 1 },
    { key: 'parking',       label: 'Parking',            type: 'boolean' },
    { key: 'titreFoncier',  label: 'Titre foncier',      type: 'text', placeholder: 'Ex: TF-2024-1234' },
  ],
  VILLA: [
    { key: 'nbChambres',    label: 'Nombre de chambres', type: 'number', min: 1 },
    { key: 'nbSallesBain',  label: 'Salles de bain',     type: 'number', min: 1 },
    { key: 'nbSalons',      label: 'Salons',             type: 'number', min: 0 },
    { key: 'nbEtages',      label: "Nombre d'étages",    type: 'number', min: 1 },
    { key: 'piscine',       label: 'Piscine',            type: 'boolean' },
    { key: 'parking',       label: 'Parking',            type: 'boolean' },
    { key: 'titreFoncier',  label: 'Titre foncier',      type: 'text', placeholder: 'Ex: TF-2024-1234' },
  ],
  BUREAU: [
    { key: 'nbPieces',      label: 'Nombre de pièces', type: 'number', min: 1 },
    { key: 'etage',         label: 'Étage',            type: 'number', min: 0 },
    { key: 'parking',       label: 'Parking',          type: 'boolean' },
    { key: 'climatisation', label: 'Climatisation',    type: 'boolean' },
  ],
  MAGASIN: [
    { key: 'nbPieces', label: 'Nombre de pièces', type: 'number', min: 1 },
    { key: 'parking',  label: 'Parking',          type: 'boolean' },
  ],
};

export const LABELS_TYPE: Record<BienType, string> = {
  TERRAIN: 'Terrain',
  APPARTEMENT: 'Appartement',
  MAISON: 'Maison',
  VILLA: 'Villa',
  BUREAU: 'Bureau',
  MAGASIN: 'Magasin',
};