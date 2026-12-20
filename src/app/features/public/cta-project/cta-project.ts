// src/app/features/public/cta-project/cta-project.ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-cta-project',
  standalone: true,
  templateUrl: './cta-project.html',
  styleUrl: './cta-project.scss'
})
export class CtaProjectComponent {
  // ✅ Coordonnées — à adapter
  readonly phone = signal('+224 620 00 00 00');
  readonly whatsapp = signal('224620000000'); // sans + ni espaces
  readonly whatsappMessage = signal(
    encodeURIComponent('Bonjour, je souhaite discuter de mon projet immobilier avec SOGUIAM.')
  );
  readonly projectMailto = signal(
    'mailto:contact@soguiam.com?subject=' +
    encodeURIComponent('Projet immobilier') +
    '&body=' +
    encodeURIComponent('Bonjour,\n\nJe souhaite discuter d\'un projet immobilier.\n\nCordialement,')
  );

  // ✅ Ouvre le téléphone
  call(): void {
    window.location.href = 'tel:' + this.phone().replace(/[^\d+]/g, '');
  }

  // ✅ Ouvre WhatsApp
  openWhatsApp(): void {
    const url = `https://wa.me/${this.whatsapp()}?text=${this.whatsappMessage()}`;
    window.open(url, '_blank', 'noopener');
  }

  // ✅ Ouvre le client mail
  discussProject(): void {
    window.location.href = this.projectMailto();
  }
}