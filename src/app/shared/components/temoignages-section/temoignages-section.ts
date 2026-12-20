// src/app/shared/components/temoignages-section/temoignages-section.ts
import {
  Component, signal, inject, OnInit, AfterViewInit,
  OnDestroy, ViewChild, ElementRef, computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { TemoignagesService, TemoignageView } from '../../../shared/services/temoignage.service';

@Component({
  selector: 'app-temoignages-section',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './temoignages-section.html',
  styleUrl: './temoignages-section.scss'
})
export class TemoignagesSectionComponent implements OnInit, AfterViewInit, OnDestroy {
  private service = inject(TemoignagesService);

  @ViewChild('marquee', { static: false })
  private marqueeRef?: ElementRef<HTMLElement>;

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly all = signal<TemoignageView[]>([]);
  readonly shouldScroll = signal(false);
  private resizeObserver?: ResizeObserver;

  readonly showForm = signal(false);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);

  readonly form = signal({
    name: '',
    role: '',
    message: '',
    rating: 1
  });

  readonly hoverRating = signal(0);

  readonly looped = computed(() => {
    const list = this.all();
    if (list.length === 0) return [];
    return this.shouldScroll() ? [...list, ...list] : list;
  });

  async ngOnInit(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const data = await this.service.listPublished();
      this.all.set(data);
      setTimeout(() => this.measureOverflow(), 0);
    } catch (e: any) {
      console.error('[Témoignages] Erreur :', e);
      this.error.set(e?.message ?? 'Impossible de charger les témoignages.');
      this.all.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  ngAfterViewInit(): void {
    this.measureOverflow();
    this.observeResize();
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  private measureOverflow(): void {
    const el = this.marqueeRef?.nativeElement;
    if (!el) return;

    const track = el.querySelector<HTMLElement>('.temoignages__marquee-track');
    if (!track) return;

    const overflow = track.scrollWidth > el.clientWidth + 1;
    this.shouldScroll.set(overflow);
  }

  private observeResize(): void {
    if (typeof ResizeObserver === 'undefined') return;
    const el = this.marqueeRef?.nativeElement;
    if (!el) return;

    this.resizeObserver = new ResizeObserver(() => {
      this.measureOverflow();
    });
    this.resizeObserver.observe(el);
  }

  async reload(): Promise<void> {
    await this.ngOnInit();
  }

  stars(rating: number): string[] {
    const n = Math.max(1, Math.min(5, Number(rating) || 1));
    return Array.from({ length: 5 }, (_, i) => (i < n ? '★' : '☆'));
  }

  openForm(): void {
    this.form.set({ name: '', role: '', message: '', rating: 1 });
    this.hoverRating.set(0);
    this.formError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    if (this.saving()) return;
    this.formError.set(null);
    this.showForm.set(false);
  }

  updateField(key: 'name' | 'role' | 'message' | 'rating', value: any): void {
    this.form.update(f => ({ ...f, [key]: value }));
  }

  setRating(n: number): void {
    const safe = Math.max(1, Math.min(5, Math.round(n)));
    this.form.update(f => ({ ...f, rating: safe }));
  }

  onStarHover(n: number): void { this.hoverRating.set(n); }
  onStarLeave(): void { this.hoverRating.set(0); }

  isStarFilled(index: number): boolean {
    const current = this.hoverRating() || this.form().rating || 1;
    return index <= current;
  }

  async submit(): Promise<void> {
    const f = this.form();
    if (!f.name.trim() || !f.message.trim()) {
      this.formError.set('Nom et message sont obligatoires.');
      return;
    }

    const rating = Math.max(1, Math.min(5, Math.round(f.rating || 1)));

    this.saving.set(true);
    this.formError.set(null);
    try {
      const created = await this.service.create({
        name: f.name.trim(),
        role: f.role.trim() || undefined,
        message: f.message.trim(),
        rating
      });
      this.all.update(list => [created, ...list]);
      this.showForm.set(false);
      setTimeout(() => this.measureOverflow(), 0);
    } catch (e: any) {
      console.error('[Témoignages] Erreur ajout :', e);
      this.formError.set(e?.message ?? 'Impossible d\'enregistrer le témoignage.');
    } finally {
      this.saving.set(false);
    }
  }
}