// src/app/shared/components/realisations-carousel/realisations-carousel.ts
import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { RealisationsService } from '../../services/realisations.service';
import { Realisation } from '../../models/realisation.model';

@Component({
  selector: 'app-realisations-carousel',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './realisations-carousel.html',
  styleUrl: './realisations-carousel.scss'
})
export class RealisationsCarouselComponent implements OnInit {

  private service = inject(RealisationsService);

  // ============================================================
  // STATE
  // ============================================================
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly realisations = signal<Realisation[]>([]);
  readonly startIndex = signal(0);

  // ============================================================
  // COMPUTED
  // ============================================================
  readonly visible = computed(() =>
    this.realisations().slice(this.startIndex(), this.startIndex() + 3)
  );

  readonly canPrev = computed(() => this.startIndex() > 0);
  readonly canNext = computed(
    () => this.startIndex() + 3 < this.realisations().length
  );

  // ============================================================
  // LIFECYCLE
  // ============================================================
  async ngOnInit(): Promise<void> {
    try {
      this.realisations.set(await this.service.listPublished());
    } catch (e: any) {
      this.error.set(e?.message ?? 'Erreur de chargement');
    } finally {
      this.loading.set(false);
    }
  }

  // ============================================================
  // NAVIGATION
  // ============================================================
  next(): void {
    if (this.canNext()) this.startIndex.update(i => i + 1);
  }

  prev(): void {
    if (this.canPrev()) this.startIndex.update(i => i - 1);
  }

  // ============================================================
  // HELPERS
  // ============================================================
  imageOf(r: Realisation): string {
    return r.cover_image || r.image_url || 'assets/placeholder-projet.jpg';
  }

  altOf(r: Realisation): string {
    return r.title || 'Réalisation SOGUIAM';
  }

  statutLabel = (s: any) => this.service.statutLabel(s);
  categoryLabel = (c: any) => this.service.categoryLabel(c);

  statutClass(s: string): string {
    return 'badge--' + s.toLowerCase().replace('_', '-');
  }
}