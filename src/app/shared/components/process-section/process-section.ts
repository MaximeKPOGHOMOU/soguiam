import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

interface ProcessStep {
  number: string;
  icon: 'search' | 'map' | 'file' | 'handshake' | 'key';
  title: string;
  description: string;
  duration: string;
}

@Component({
  selector: 'app-process-section',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './process-section.html',
  styleUrl: './process-section.scss'
})
export class ProcessSectionComponent {
  readonly steps: ProcessStep[] = [
    {
      number: '01',
      icon: 'search',
      title: 'On vous écoute',
      description: 'Budget, localisation, projet de vie : on cerne vos besoins en un échange pour ne vous proposer que l\'essentiel.',
      duration: '24h'
    },
    {
      number: '02',
      icon: 'map',
      title: 'On vous fait visiter',
      description: 'Une sélection de terrains vérifiés et titrés, visités sur place ou par drone, selon vos critères.',
      duration: '3-5 jours'
    },
    {
      number: '03',
      icon: 'file',
      title: 'On sécurise',
      description: 'Titre foncier, cadastre, litiges : notre équipe juridique contrôle tout. Vous achetez l\'esprit tranquille.',
      duration: '5-7 jours'
    },
    {
      number: '04',
      icon: 'handshake',
      title: 'On signe ensemble',
      description: 'Direction le notaire pour officialiser la vente et transférer la propriété à votre nom.',
      duration: '1-2 jours'
    },
    {
      number: '05',
      icon: 'key',
      title: 'On vous remet les clés',
      description: 'Documents officiels en main, vous êtes propriétaire. Et on reste là pour la suite.',
      duration: 'Le jour J'
    }
  ];
}