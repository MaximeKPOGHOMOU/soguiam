import { Component } from '@angular/core';
import { MOCK_REALISATIONS } from '../../data/mock-realisations';
import { Realisation } from '../../models/realisation.model';

@Component({
  selector: 'app-realisations-carousel',
  standalone: true,
  templateUrl: './realisations-carousel.html',
  styleUrl: './realisations-carousel.scss'
})
export class RealisationsCarouselComponent {
  readonly realisations: Realisation[] = MOCK_REALISATIONS;
  startIndex = 0;

  next(): void {
    if (this.startIndex + 3 < this.realisations.length) {
      this.startIndex++;
    }
  }

  prev(): void {
    if (this.startIndex > 0) {
      this.startIndex--;
    }
  }

  get visible(): Realisation[] {
    return this.realisations.slice(this.startIndex, this.startIndex + 3);
  }
}