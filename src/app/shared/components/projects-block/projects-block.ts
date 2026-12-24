import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import {
  Realisation,
  REALISATION_STATUS_LABELS
} from '../../models/realisation.model';
import { RealisationsService } from '../../services/realisations.service';

@Component({
  selector: 'app-projects-block',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styleUrl: './projects-block.scss',
  templateUrl: './projects-block.html',
})
export class ProjectsBlockComponent {
  private readonly service = inject(RealisationsService);

  readonly loading      = signal(true);
  readonly error        = signal<string | null>(null);
  readonly realisations = signal<Realisation[]>([]);

  private readonly maxVisible = 3;
  readonly visible = computed(() =>
    this.realisations().slice(0, this.maxVisible)
  );

  constructor() {
    this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const list = await this.service.listPublished();
      this.realisations.set(list);
    } catch (err: unknown) {
      this.error.set((err as Error)?.message ?? 'Erreur de chargement.');
    } finally {
      this.loading.set(false);
    }
  }

  async recharger(): Promise<void> {
    await this.load();
  }

  imageOf(r: Realisation): string {
    return r.image_url || r.cover_image || 'assets/images/placeholder.jpg';
  }

  altOf(r: Realisation): string {
    return r.title ?? 'Réalisation';
  }

  statutLabel(status: Realisation['status']): string {
    return REALISATION_STATUS_LABELS[status] ?? status;
  }

  statutClass(status: Realisation['status']): string {
    switch (status) {
      case 'EN_COURS': return 'projects__badge--en-cours';
      case 'TERMINE':  return 'projects__badge--termine';
      case 'A_VENIR':  return 'projects__badge--a-venir';
      default:         return '';
    }
  }
}