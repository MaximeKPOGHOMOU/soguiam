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

  async toggleFavorite(event: Event): Promise<void> {
    event.stopPropagation();
    const newValue = !this.bien.favorite;
    this.bien.favorite = newValue;

    try {
      await this.bienService.updateFavorite(this.bien.id, newValue);
    } catch (error) {
      this.bien.favorite = !newValue;
      console.error('Erreur favori', error);
    }
  }
}