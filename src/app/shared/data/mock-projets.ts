import { Projet } from '../models/projet.model';

// MOCK — remplacer par un service API (GET /projets)
export const MOCK_PROJETS: Projet[] = [
  { id: 1, title: 'Lotissement moderne de Kassa', description: 'Voirie bitumée, éclairage public et espaces verts.' },
  { id: 2, title: 'Cité résidentielle de Kagbélen', description: 'Parcelles viabilisées et cadre de vie sécurisé.' },
  { id: 3, title: 'Zone d’activités de Dubréka', description: 'Terrains professionnels et accès routier direct.' }
];