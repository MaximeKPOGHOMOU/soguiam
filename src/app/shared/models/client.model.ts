// src/app/shared/models/client.model.ts

export interface Client {
  id?: string;
  nom: string;
  prenom?: string;
  email?: string;
  telephone?: string;
  adresse?: string;
  ville?: string;
  note?: string;
  created_at?: string;
  updated_at?: string;
}