import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SectionDividerComponent } from '../../../shared/components/section-divider/section-divider';
import { RouterLink } from '@angular/router';

interface TeamMember {
  name: string;
  role: string;
  initials: string;
  imageUrl: string;
}

interface Milestone {
  year: string;
  title: string;
  description: string;
}

interface Value {
  icon: 'shield' | 'handshake' | 'sparkles' | 'users';
  title: string;
  description: string;
}

@Component({
  selector: 'app-a-propos',
  standalone: true,
  imports: [CommonModule, SectionDividerComponent, RouterLink],
  templateUrl: './a-propos.html',
  styleUrl: './a-propos.scss'
})
export class AProposComponent {
  readonly milestones: Milestone[] = [
    { year: '2018', title: 'Naissance de SOGUIAM', description: 'Création de l\'entreprise à Conakry avec une vision claire : rendre le foncier accessible et sécurisé.' },
    { year: '2020', title: 'Premiers grands projets', description: 'Aménagement de plusieurs lotissements dans la périphérie de Conakry.' },
    { year: '2022', title: 'Expansion nationale', description: 'Ouverture d\'antennes à Dubréka, Kipé et Matoto pour couvrir tout le Grand Conakry.' },
    { year: '2024', title: 'Plus de 500 clients', description: 'Plus de 500 familles et investisseurs accompagnés dans leurs projets immobiliers.' }
  ];

  readonly values: Value[] = [
    { icon: 'shield', title: 'Confiance', description: 'Chaque transaction est sécurisée, transparente et documentée.' },
    { icon: 'handshake', title: 'Proximité', description: 'Un interlocuteur dédié vous accompagne à chaque étape.' },
    { icon: 'sparkles', title: 'Excellence', description: 'Des biens sélectionnés, aménagés et valorisés avec soin.' },
    { icon: 'users', title: 'Humain', description: 'Derrière chaque terrain, il y a un projet de vie que nous respectons.' }
  ];

  readonly team: TeamMember[] = [
    {
      name: 'Mathieu KPOGHOMOU',
      role: 'Directeur Général',
      initials: 'MS',
      imageUrl: 'assets/images/ouo ouo.jpeg'
    },
    {
      name: 'Bosco KPOGHOMOU',
      role: 'Agent Immobilier',
      initials: 'AD',
      imageUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80'
    },
    {
      name: 'Maxime KPOGHOMOU',
      role: 'Responsable Technique',
      initials: 'IC',
      imageUrl: 'assets/images/max.jpeg'
    },
  ];

  readonly stats = [
    { value: '500+', label: 'Clients accompagnés' },
    { value: '1 200+', label: 'Terrains vendus' },
    { value: '7', label: 'Villes couvertes' },
    { value: '6', label: 'Années d\'expérience' }
  ];
}