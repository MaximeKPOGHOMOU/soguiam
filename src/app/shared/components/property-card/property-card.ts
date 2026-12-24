import { Component, Input, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import { Bien, LABELS_TYPE } from '../../models/bien.model';
import { BienService } from '../../services/bien.service';

@Component({
  selector: 'app-property-card',
  standalone: true,
  imports: [DecimalPipe],
  templateUrl: './property-card.html',
  styleUrl: './property-card.scss'
})
export class PropertyCardComponent {
  @Input({ required: true }) bien!: Bien;

  private readonly router = inject(Router);
  private readonly bienService = inject(BienService);

  /** Label du statut commercial (À vendre / À louer) */
  get statusLabel(): string {
    return this.bien.status === 'A_VENDRE' ? 'À vendre' : 'À louer';
  }

  /** Label du type de bien (Terrain, Appartement…) */
  get typeLabel(): string {
    return LABELS_TYPE[this.bien.typeBien] ?? this.bien.typeBien;
  }

  /** Vrai si le bien est en location (pour afficher /mois) */
  get isLocation(): boolean {
    return this.bien.status === 'A_LOUER';
  }

  goToDetails(): void {
    this.router.navigate(['/biens', this.bien.id]);
  }

  /**
   * ✅ Partage le bien via Web Share API (mobile) ou copie du lien (desktop)
   */
  async onShare(event: Event): Promise<void> {
    event.stopPropagation(); // ⚠️ empêche la navigation vers les détails

    const url = `${window.location.origin}/biens/${this.bien.id}`;
    const title = this.bien.title ?? 'Bien immobilier';
    const text = `${this.bien.title} — ${this.bien.city}`;

    // 1) Web Share API (mobile + navigateurs récents)
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
      } catch {
        // Annulé par l'utilisateur → rien
      }
      return;
    }

    // 2) Fallback : copie dans le presse-papiers
    try {
      await navigator.clipboard.writeText(url);
      this.showToast('Lien copié dans le presse-papiers');
    } catch {
      // 3) Dernier recours
      window.prompt('Copiez ce lien :', url);
    }
  }

  /** Petit toast simple (optionnel : remplace par ton service toast) */
  private showToast(message: string): void {
    const el = document.createElement('div');
    el.textContent = message;
    el.style.cssText = `
      position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
      background: #0f172a; color: #fff; padding: 10px 18px;
      border-radius: 999px; font-size: 13px; z-index: 9999;
      box-shadow: 0 6px 20px rgba(0,0,0,.25);
    `;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2200);
  }
}