import { Component } from '@angular/core';

interface Advantage {
  icon: 'handshake' | 'building' | 'chart' | 'headset';
  title: string;
  subtitle: string;
}

@Component({
  selector: 'app-advantages-bar',
  standalone: true,
  templateUrl: './advantages-bar.html',
  styleUrl: './advantages-bar.scss'
})
export class AdvantagesBarComponent {
  readonly items: Advantage[] = [
    { icon: 'handshake', title: 'Transaction sécurisée', subtitle: 'Achetez en toute sérénité' },
    { icon: 'building',  title: 'Aménagement de qualité', subtitle: 'Des projets bien pensés' },
    { icon: 'chart',     title: 'Valorisation durable', subtitle: 'Investissez intelligemment' },
    { icon: 'headset',   title: 'Accompagnement dédié', subtitle: 'Une équipe à votre écoute' }
  ];
}