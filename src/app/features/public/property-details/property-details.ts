// src/app/pages/property-details/property-details.ts
import {
  Component, OnInit, OnDestroy,
  signal, computed, inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import * as L from 'leaflet';
import { BienService } from '../../../shared/services/bien.service';
import { MessagesService } from '../../../shared/services/messages.service';
import {
  Bien, LABELS_TYPE, LABELS_STATUS
} from '../../../shared/models/bien.model';
import { ToastService } from '../../../shared/services/toasts.service';

interface MediaItem {
  type: 'image' | 'video';
  src: string;
  thumb?: string;
}

@Component({
  selector: 'app-property-details',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './property-details.html',
  styleUrl: './property-details.scss'
})
export class PropertyDetailsComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private bienService = inject(BienService);
  private messagesService = inject(MessagesService);
  private toast = inject(ToastService);

  readonly LABELS_TYPE = LABELS_TYPE;
  readonly LABELS_STATUS = LABELS_STATUS;

  bien = signal<Bien | null>(null);
  loading = signal(true);

  images: MediaItem[] = [];
  videos: MediaItem[] = [];
  activeMedia = signal<MediaItem | null>(null);
  activeTab = signal<'images' | 'videos'>('images');

  // Tableau dérivé pour @for/track (force la recréation du nœud média)
  readonly currentStageMedia = computed<MediaItem[]>(() => {
    const m = this.activeMedia();
    return m ? [m] : [];
  });

  readonly sending = signal(false);
  model = { nom: '', email: '', telephone: '', message: '' };

  private map?: L.Map;
  private marker?: L.Marker;
  private mapResizeObserver?: ResizeObserver;
  private mapInitTimeout?: ReturnType<typeof setTimeout>;

  async ngOnInit(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.router.navigate(['/biens']);
      return;
    }

    try {
      const data = await this.bienService.getById(Number(id));

      if (!data || data.publicationStatus !== 'PUBLISHED') {
        this.router.navigate(['/biens']);
        return;
      }

      this.bien.set(data);

      this.images = [
        { type: 'image' as const, src: data.imageUrl },
        ...(data.photoUrls ?? []).map(src => ({ type: 'image' as const, src }))
      ].filter(m => !!m.src && m.src.trim() !== '');

      this.videos = (data.videoUrls ?? []).map(v => ({
        type: 'video' as const,
        src: v.src,
        thumb: v.thumb
      }));

      this.activeTab.set(this.images.length > 0 ? 'images' : 'videos');
      this.activeMedia.set(this.currentList[0] ?? null);

      // Init différée + double rAF pour laisser le DOM se stabiliser
      this.mapInitTimeout = setTimeout(() => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => this.initMap());
        });
      }, 0);

    } catch (e) {
      console.error(e);
      this.toast.show('Erreur', 'Impossible de charger le bien.', 'error');
      this.router.navigate(['/biens']);
    } finally {
      this.loading.set(false);
    }
  }

  ngOnDestroy(): void {
    if (this.mapInitTimeout) {
      clearTimeout(this.mapInitTimeout);
      this.mapInitTimeout = undefined;
    }
    this.mapResizeObserver?.disconnect();
    this.mapResizeObserver = undefined;
    this.map?.remove();
    this.map = undefined;
    this.marker = undefined;
  }

  // ============================================================
  // MÉDIAS
  // ============================================================

  get currentList(): MediaItem[] {
    return this.activeTab() === 'images' ? this.images : this.videos;
  }

  get hasImages(): boolean { return this.images.length > 0; }
  get hasVideos(): boolean { return this.videos.length > 0; }

  selectTab(tab: 'images' | 'videos'): void {
    this.activeTab.set(tab);
    this.activeMedia.set(this.currentList[0] ?? null);
  }

  selectMedia(media: MediaItem): void {
    this.activeMedia.set(media);
  }

  // Permet de scroller horizontalement avec la molette de la souris
  onThumbsWheel(event: WheelEvent): void {
    const el = event.currentTarget as HTMLElement | null;
    if (!el) return;
    if (el.scrollWidth > el.clientWidth) {
      event.preventDefault();
      el.scrollLeft += event.deltaY;
    }
  }

  // ============================================================
  // CARACTÉRISTIQUES
  // ============================================================

  hasCaracteristiques(b: Bien): boolean {
    return !!(
      b.nbChambres || b.nbSallesBain || b.nbSalons ||
      b.nbEtages || (b.etage !== undefined && b.etage !== null) ||
      b.nbPieces || b.titreFoncier ||
      b.meuble || b.parking || b.piscine || b.climatisation
    );
  }

  // ============================================================
  // CARTE — FIX FANTÔME LEAFLET
  // ============================================================

  private initMap(): void {
    const b = this.bien();
    if (!b || b.latitude == null || b.longitude == null) return;

    const el = document.getElementById('detail-map');
    if (!el) return;

    if (this.map) {
      this.map.remove();
      this.map = undefined;
      this.marker = undefined;
    }

    this.map = L.map(el, {
      scrollWheelZoom: false,
      zoomAnimation: true,
      fadeAnimation: false,
    }).setView([b.latitude, b.longitude], 15);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
      crossOrigin: true,
    }).addTo(this.map);

    const customIcon = L.divIcon({
      className: 'custom-leaflet-marker',
      html: `
      <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="#0066B3" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
        <circle cx="12" cy="10" r="3" fill="#fff"/>
      </svg>
    `,
      iconSize: [40, 40],
      iconAnchor: [20, 40],
      popupAnchor: [0, -40],
    });

    this.marker = L.marker([b.latitude, b.longitude], { icon: customIcon }).addTo(this.map);
    this.marker.bindPopup(`<strong>${b.title}</strong><br>${b.city}`).openPopup();

    requestAnimationFrame(() => this.map?.invalidateSize());
    setTimeout(() => this.map?.invalidateSize(), 50);
    setTimeout(() => this.map?.invalidateSize(), 150);
    setTimeout(() => this.map?.invalidateSize(), 350);

    if (typeof ResizeObserver !== 'undefined') {
      this.mapResizeObserver?.disconnect();
      this.mapResizeObserver = new ResizeObserver(() => {
        this.map?.invalidateSize();
      });
      this.mapResizeObserver.observe(el);
    }

    if (typeof IntersectionObserver !== 'undefined') {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            this.map?.invalidateSize();
          }
        });
      });
      io.observe(el);
    }
  }

  // ============================================================
  // FORMULAIRE — ENVOI VERS SUPABASE
  // ============================================================

  async onSubmit(form: NgForm): Promise<void> {
    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    const b = this.bien();
    if (!b) {
      this.toast.show('Erreur', 'Bien introuvable.', 'error');
      return;
    }

    this.sending.set(true);

    try {
      await this.messagesService.send({
        nom: this.model.nom,
        email: this.model.email || null,
        telephone: this.model.telephone || null,
        message: this.model.message,
        bien_id: b.id
      });

      this.toast.show(
        'Message envoyé !',
        'Nous vous recontacterons sous 24h.',
        'success'
      );

      form.resetForm();
      this.model = { nom: '', email: '', telephone: '', message: '' };

    } catch (error: any) {
      console.error(error);
      this.toast.show(
        'Erreur',
        error?.message ?? "Impossible d'envoyer le message.",
        'error'
      );
    } finally {
      this.sending.set(false);
    }
  }
}