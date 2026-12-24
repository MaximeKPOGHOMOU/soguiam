import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

interface Service {
  icon: 'terrain' | 'building' | 'handshake' | 'chart' | 'home' | 'key';
  title: string;
  description: string;
}

@Component({
  selector: 'app-services-section',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './services-section.html',
  styleUrl: './services-section.scss'
})
export class ServicesSectionComponent {
  readonly services: Service[] = [
    {
      icon: 'terrain',
      title: 'Achat et vente de terrains',
      description: 'Terrains résidentiels, commerciaux et agricoles dans toute la Guinée, avec titre foncier sécurisé.'
    },
    {
      icon: 'building',
      title: 'Aménagement foncier',
      description: 'Lotissement, viabilisation, bornage et aménagement complet de vos parcelles.'
    },
    {
      icon: 'handshake',
      title: 'Conseil immobilier',
      description: 'Accompagnement personnalisé pour vos projets d\'achat, de vente ou d\'investissement.'
    },
    {
      icon: 'chart',
      title: 'Promotion immobilière',
      description: 'Développement de programmes immobiliers modernes et adaptés à vos besoins.'
    },
    {
      icon: 'home',
      title: 'Location et gestion',
      description: 'Location de biens et gestion locative complète pour propriétaires et locataires.'
    },
    {
      icon: 'key',
      title: 'Suivi de projets',
      description: 'Suivi technique et administratif de votre projet, de la conception à la livraison.'
    }
  ];

  /**
   * ✅ Construit le lien WhatsApp avec le titre du service encodé.
   * Évite l'erreur NG8004 (pas de pipe encodeURIComponent en Angular).
   */
  whatsappLink(serviceTitle: string): string {
    const message = `Bonjour SOGUIAM, je suis intéressé par votre service : ${serviceTitle}.`;
    return `https://wa.me/224622250866?text=${encodeURIComponent(message)}`;
  }
}