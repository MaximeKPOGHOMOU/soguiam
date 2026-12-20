import { Realisation } from '../models/realisation.model';

// MOCK — remplacer par un service API (GET /realisations)
export const MOCK_REALISATIONS: Realisation[] = [
  {
    id: 1,
    title: 'Voirie de lotissement',
    imageUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=800&q=70',
    imageAlt: 'Voirie d’un lotissement moderne'
  },
  {
    id: 2,
    title: 'Terrains viabilisés',
    imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=70',
    imageAlt: 'Terrains viabilisés et bornés'
  },
  {
    id: 3,
    title: 'Villa témoin',
    imageUrl: 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=800&q=70',
    imageAlt: 'Villa témoin du programme SOGUIAM'
  }
];