import { Temoignage } from '../models/temoignage.model';

// MOCK — remplacer par un service API (GET /temoignages)
export const MOCK_TEMOIGNAGES: Temoignage[] = [
  {
    id: 1,
    name: 'Fatoumata Diallo',
    role: 'Investisseuse à Conakry',
    message:
      'SOGUIAM m’a accompagnée de A à Z pour l’achat de mon terrain à Kipé. Tout était clair, sécurisé, et l’équipe a répondu à toutes mes questions. Je recommande vivement.',
    rating: 5,
    avatarInitials: 'FD'
  },
  {
    id: 2,
    name: 'Mamadou Bah',
    role: 'Propriétaire à Dubréka',
    message:
      'J’ai acheté un terrain à aménager à Dubréka. La procédure a été rapide, le titre foncier en règle, et le suivi après-vente est excellent. Une vraie confiance.',
    rating: 5,
    avatarInitials: 'MB'
  },
  {
    id: 3,
    name: 'Aïssatou Camara',
    role: 'Cliente particulière',
    message:
      'Ce qui m’a séduite, c’est la transparence des prix et la qualité des terrains proposés. SOGUIAM tient ses promesses, et ça change tout.',
    rating: 5,
    avatarInitials: 'AC'
  },
  {
    id: 4,
    name: 'Ibrahima Sow',
    role: 'Investisseur à Matoto',
    message:
      'Un service client réactif, des terrains bien situés et un accompagnement juridique impeccable. SOGUIAM est devenu mon partenaire immobilier de confiance.',
    rating: 4,
    avatarInitials: 'IS'
  },
  {
    id: 5,
    name: 'Mariam Touré',
    role: 'Cliente à Sonfonia',
    message:
      'L’équipe SOGUIAM est à l’écoute et disponible. J’ai pu visiter plusieurs terrains avant de faire mon choix, sans aucune pression. Merci pour ce professionnalisme.',
    rating: 5,
    avatarInitials: 'MT'
  }
];