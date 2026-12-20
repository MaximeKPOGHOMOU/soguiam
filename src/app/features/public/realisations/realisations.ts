import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { RealisationsCarouselComponent } from '../../../shared/components/realisations-carousel/realisations-carousel';

@Component({
  selector: 'app-realisations',
  standalone: true,
  imports: [CommonModule, RouterLink, RealisationsCarouselComponent],
  templateUrl: './realisations.html',
  styleUrl: './realisations.scss'
})
export class RealisationsComponent {}