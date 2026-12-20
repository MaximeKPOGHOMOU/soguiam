// src/app/shared/models/message.model.ts
import { Bien } from './bien.model';

export interface Message {
  id?: string;
  nom: string;
  email?: string | null;
  telephone?: string | null;
  message: string;
  bien_id?: number | null;
  lu?: boolean;
  created_at?: string;

  bien?: Pick<
    Bien,
    'id' | 'title' | 'city' | 'status' | 'priceGnf' | 'surfaceM2' | 'typeBien' | 'imageUrl'
  > | null;
}

export type CreateMessageDto = Pick<
  Message,
  'nom' | 'email' | 'telephone' | 'message' | 'bien_id'
>;