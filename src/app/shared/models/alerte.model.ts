export interface Alerte {
  id?: number;
  nom_complet: string;
  email: string;
  telephone?: string | null;
  zone?: string | null;
  type_bien?: string | null;
  budget?: string | null;
  active?: boolean;
  created_at?: string;
}

export interface AlerteInput {
  nom_complet: string;
  email: string;
  telephone?: string | null;
  zone?: string | null;
  type_bien?: string | null;
  budget?: string | null;
}