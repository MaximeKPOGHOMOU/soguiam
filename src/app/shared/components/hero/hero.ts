import { Component, signal, OnDestroy } from '@angular/core';
import { SearchTerrainFormComponent } from '../search-terrain-form/search-terrain-form';

interface HeroSlide {
  imageUrl: string;
  imageAlt: string;
}

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [SearchTerrainFormComponent],
  templateUrl: './hero.html',
  styleUrl: './hero.scss'
})
export class HeroComponent implements OnDestroy {
readonly slides: HeroSlide[] = [
  {
    imageUrl: 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1920&q=80',
    imageAlt: 'Chantier d\'aménagement avec engins et terrassement'
  },
  {
    imageUrl: 'https://images.unsplash.com/photo-1473968512647-3e447244af8f?auto=format&fit=crop&w=1920&q=80',
    imageAlt: 'Drone en vol filmant un terrain pour une visite virtuelle'
  },
  {
    imageUrl: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1920&q=80',
    imageAlt: 'Chantier de construction avec structures en béton'
  }
];

  readonly current = signal(0);
  readonly videoOpen = signal(false);

  private timer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.startTimer();
  }

  startTimer(): void {
    this.stopTimer();
    this.timer = setInterval(() => this.next(), 8000);
  }

  stopTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  // ⚠️ Les @HostListener mouseenter / mouseleave ont été SUPPRIMÉS
  // → le carrousel continue de défiler même au survol

  next(): void {
    this.current.update(i => (i + 1) % this.slides.length);
  }

  goTo(i: number): void {
    this.current.set(i);
    this.startTimer();   // relance le timer à 0 après un clic
  }

  openVideo(): void { this.videoOpen.set(true); }
  closeVideo(): void { this.videoOpen.set(false); }

  scrollDown(): void {
    window.scrollBy({ top: window.innerHeight, behavior: 'smooth' });
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }
}