
import {
  Component, Input, Output, EventEmitter,
  AfterViewInit, OnChanges, SimpleChanges, OnDestroy, inject,
  ChangeDetectionStrategy, ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import { BienService } from '../../../../shared/services/bien.service';
import {
  Bien, BienType, BienStatus, CreateBienDto
} from '../../../../shared/models/bien.model';

@Component({
  selector: 'app-bien-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './bien-form.html',
  styleUrl: './bien-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class BienFormComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() isVisible = false;
  @Input() bienToEdit: Bien | null = null;

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<Bien>();

  saving = false;
  formMessage = '';

  form: any = this.emptyForm();

  champsDisponibles: {
    key: string;
    label: string;
    type: 'number' | 'text' | 'boolean';
    placeholder?: string;
    min?: number;
  }[] = [];

  // ============================================================
  // FICHIERS MÉDIAS
  // ============================================================

  selectedImage: File | null = null;
  selectedPhotos: File[] = [];
  selectedVideos: File[] = [];

  imagePreview: string | null = null;
  photosPreviews: string[] = [];

  // ============================================================
  // GPS + RECHERCHE + CARTE
  // ============================================================

  searchQuery = '';
  searching = false;
  searchMessage = '';
  searchError = false;

  locating = false;
  gpsAccuracy: number | null = null;

  private map?: L.Map;
  private marker?: L.Marker;
  private circle?: L.Circle;

  private bienService = inject(BienService);
  private cdr = inject(ChangeDetectorRef);

  get isEditMode(): boolean {
    return !!this.bienToEdit;
  }

  ngAfterViewInit(): void {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isVisible']) {
      if (this.isVisible) {
        if (this.bienToEdit) {
          this.fillFromBien(this.bienToEdit);
        } else {
          this.resetForm();
        }

        setTimeout(() => this.initMap(), 100);
      } else {
        this.destroyMap();
      }
    }

    if (changes['bienToEdit'] && this.isVisible) {
      if (this.bienToEdit) {
        this.fillFromBien(this.bienToEdit);
      } else {
        this.resetForm();
      }
    }
  }

  ngOnDestroy(): void {
    this.destroyMap();
  }

  // ============================================================
  // FORMULAIRE VIDE
  // ============================================================

  private emptyForm() {
    return {
      title: '',
      city: '',
      typeBien: 'TERRAIN' as BienType,
      surfaceM2: null,
      priceGnf: null,
      imageUrl: '',
      imageAlt: '',
      status: '' as BienStatus | '',
      favorite: false,
      photos: 0,
      latitude: null,
      longitude: null,
      rayonM: 100,
      nbChambres: undefined,
      nbSallesBain: undefined,
      nbSalons: undefined,
      nbEtages: undefined,
      etage: undefined,
      meuble: undefined,
      parking: undefined,
      piscine: undefined,
      climatisation: undefined,
      titreFoncier: undefined,
      nbPieces: undefined,
    };
  }

  // ============================================================
  // CHARGER UN BIEN À MODIFIER
  // ============================================================

  private fillFromBien(bien: Bien): void {
    this.form = {
      title: bien.title,
      city: bien.city,
      typeBien: bien.typeBien,
      surfaceM2: bien.surfaceM2,
      priceGnf: bien.priceGnf,
      imageUrl: bien.imageUrl,
      imageAlt: bien.imageAlt,
      status: bien.status,
      favorite: bien.favorite,
      photos: bien.photos,
      latitude: bien.latitude ?? null,
      longitude: bien.longitude ?? null,
      rayonM: bien.rayonM ?? 100,
      nbChambres: bien.nbChambres,
      nbSallesBain: bien.nbSallesBain,
      nbSalons: bien.nbSalons,
      nbEtages: bien.nbEtages,
      etage: bien.etage,
      meuble: bien.meuble,
      parking: bien.parking,
      piscine: bien.piscine,
      climatisation: bien.climatisation,
      titreFoncier: bien.titreFoncier,
      nbPieces: bien.nbPieces,
    };

    this.champsDisponibles = this.getChampsParType(bien.typeBien);

    this.imagePreview = bien.imageUrl || null;
    this.photosPreviews = bien.photoUrls ? [...bien.photoUrls] : [];

    this.selectedImage = null;
    this.selectedPhotos = [];
    this.selectedVideos = [];

    this.formMessage = '';
    this.searchQuery = '';
    this.searchMessage = '';
    this.searchError = false;
    this.gpsAccuracy = null;
    this.locating = false;
    this.searching = false;

    this.cdr.markForCheck();
  }

  // ============================================================
  // RÉINITIALISER LE FORMULAIRE
  // ============================================================

  private resetForm(): void {
    this.form = this.emptyForm();
    this.champsDisponibles = [];

    this.selectedImage = null;
    this.selectedPhotos = [];
    this.selectedVideos = [];

    this.imagePreview = null;
    this.photosPreviews = [];

    this.formMessage = '';
    this.searchQuery = '';
    this.searchMessage = '';
    this.searchError = false;
    this.gpsAccuracy = null;
    this.locating = false;
    this.searching = false;

    this.onTypeBienChange('TERRAIN');

    this.cdr.markForCheck();
  }

  // ============================================================
  // CHANGEMENT DU TYPE DE BIEN
  // ============================================================

  onTypeBienChange(type: BienType): void {
    this.champsDisponibles = this.getChampsParType(type);

    this.form.nbChambres = undefined;
    this.form.nbSallesBain = undefined;
    this.form.nbSalons = undefined;
    this.form.nbEtages = undefined;
    this.form.etage = undefined;
    this.form.meuble = undefined;
    this.form.parking = undefined;
    this.form.piscine = undefined;
    this.form.climatisation = undefined;
    this.form.titreFoncier = undefined;
    this.form.nbPieces = undefined;

    this.cdr.markForCheck();
  }

  private getChampsParType(type: BienType): any[] {
    switch (type) {
      case 'TERRAIN':
        return [
          {
            key: 'titreFoncier',
            label: 'Titre foncier',
            type: 'text',
            placeholder: 'Ex: TF-2024-1234'
          },
        ];

      case 'APPARTEMENT':
        return [
          { key: 'nbChambres', label: 'Nombre de chambres', type: 'number', min: 1 },
          { key: 'nbSallesBain', label: 'Salles de bain', type: 'number', min: 1 },
          { key: 'nbSalons', label: 'Salons', type: 'number', min: 0 },
          { key: 'etage', label: 'Étage', type: 'number', min: 0 },
          { key: 'meuble', label: 'Meublé', type: 'boolean' },
          { key: 'parking', label: 'Parking', type: 'boolean' },
          { key: 'climatisation', label: 'Climatisation', type: 'boolean' },
        ];

      case 'MAISON':
        return [
          { key: 'nbChambres', label: 'Nombre de chambres', type: 'number', min: 1 },
          { key: 'nbSallesBain', label: 'Salles de bain', type: 'number', min: 1 },
          { key: 'nbSalons', label: 'Salons', type: 'number', min: 0 },
          { key: 'nbEtages', label: "Nombre d'étages", type: 'number', min: 1 },
          { key: 'parking', label: 'Parking', type: 'boolean' },
          {
            key: 'titreFoncier',
            label: 'Titre foncier',
            type: 'text',
            placeholder: 'Ex: TF-2024-1234'
          },
        ];

      case 'VILLA':
        return [
          { key: 'nbChambres', label: 'Nombre de chambres', type: 'number', min: 1 },
          { key: 'nbSallesBain', label: 'Salles de bain', type: 'number', min: 1 },
          { key: 'nbSalons', label: 'Salons', type: 'number', min: 0 },
          { key: 'nbEtages', label: "Nombre d'étages", type: 'number', min: 1 },
          { key: 'piscine', label: 'Piscine', type: 'boolean' },
          { key: 'parking', label: 'Parking', type: 'boolean' },
          {
            key: 'titreFoncier',
            label: 'Titre foncier',
            type: 'text',
            placeholder: 'Ex: TF-2024-1234'
          },
        ];

      case 'BUREAU':
        return [
          { key: 'nbPieces', label: 'Nombre de pièces', type: 'number', min: 1 },
          { key: 'etage', label: 'Étage', type: 'number', min: 0 },
          { key: 'parking', label: 'Parking', type: 'boolean' },
          { key: 'climatisation', label: 'Climatisation', type: 'boolean' },
        ];

      case 'MAGASIN':
        return [
          { key: 'nbPieces', label: 'Nombre de pièces', type: 'number', min: 1 },
          { key: 'parking', label: 'Parking', type: 'boolean' },
        ];

      default:
        return [];
    }
  }

  getChampValue(key: string): any {
    return (this.form as any)[key];
  }

  setChampValue(key: string, value: any): void {
    (this.form as any)[key] = value;
    this.cdr.markForCheck();
  }

  // ============================================================
  // GPS — MA POSITION ACTUELLE
  // ============================================================

  useMyLocation(): void {
    if (!navigator.geolocation) {
      this.searchMessage = '❌ La géolocalisation n\'est pas supportée.';
      this.searchError = true;
      this.locating = false;
      this.cdr.markForCheck();
      return;
    }

    this.locating = true;
    this.searchMessage = 'Recherche de votre position...';
    this.searchError = false;
    this.gpsAccuracy = null;
    this.cdr.markForCheck();

    const safetyTimeout = setTimeout(() => {
      if (this.locating) {
        this.locating = false;
        this.searchMessage =
          '❌ Le GPS ne répond pas. Vérifiez vos autorisations ou utilisez la recherche.';
        this.searchError = true;
        this.cdr.markForCheck();
      }
    }, 10000);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        clearTimeout(safetyTimeout);
        this.locating = false;

        const lat = Number(position.coords.latitude);
        const lon = Number(position.coords.longitude);
        const accuracy = Math.round(position.coords.accuracy);

        this.form.latitude = lat;
        this.form.longitude = lon;
        this.gpsAccuracy = accuracy;

        if (this.map) {
          if (!this.marker) {
            this.marker = L.marker([lat, lon], {
              draggable: true,
              icon: this.getCustomIcon(),
            }).addTo(this.map);

            this.marker.on('dragend', () => {
              const pos = this.marker!.getLatLng();
              this.form.latitude = Number(pos.lat);
              this.form.longitude = Number(pos.lng);
              this.circle?.setLatLng([pos.lat, pos.lng]);
              this.reverseGeocode(pos.lat, pos.lng);
              this.cdr.markForCheck();
            });
          } else {
            this.marker.setLatLng([lat, lon]);
          }

          if (!this.circle) {
            this.circle = L.circle([lat, lon], {
              radius: this.form.rayonM ?? 100,
              color: '#0066B3',
              fillColor: '#0066B3',
              fillOpacity: 0.15,
              weight: 2,
              dashArray: '5, 5',
            }).addTo(this.map);
          } else {
            this.circle.setLatLng([lat, lon]);
          }

          this.map.setView([lat, lon], 18);
        }

        let quality = '';

        if (accuracy <= 10) quality = '✅ Excellente précision';
        else if (accuracy <= 30) quality = '✅ Bonne précision';
        else if (accuracy <= 100) quality = '⚠️ Précision moyenne';
        else quality = '⚠️ Précision faible (position approximative)';

        this.searchMessage =
          `📍 Position captée (précision ${accuracy} m) — ${quality}`;

        this.searchError = accuracy > 100;
        this.cdr.markForCheck();
      },
      (error) => {
        clearTimeout(safetyTimeout);
        this.locating = false;

        let msg = 'Impossible d\'obtenir votre position.';

        if (error.code === error.PERMISSION_DENIED) {
          msg = '❌ Vous avez refusé la géolocalisation. Autorisez-la dans le navigateur.';
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          msg = '❌ Position indisponible. Vérifiez que votre GPS est activé.';
        } else if (error.code === error.TIMEOUT) {
          msg = '❌ Délai dépassé. Réessayez.';
        }

        this.searchMessage = msg;
        this.searchError = true;
        this.cdr.markForCheck();
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }

  // ============================================================
  // RECHERCHE PAR ADRESSE
  // ============================================================

  async searchAddress(event?: Event): Promise<void> {
    if (event) event.preventDefault();

    const query = this.searchQuery.trim();

    if (!query) {
      this.searchMessage = 'Tapez une adresse à rechercher.';
      this.searchError = true;
      this.cdr.markForCheck();
      return;
    }

    this.searching = true;
    this.searchMessage = '';
    this.searchError = false;
    this.cdr.markForCheck();

    try {
      const url =
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=gn&q=${encodeURIComponent(query)}`;

      const res = await fetch(url, {
        headers: { 'Accept': 'application/json' }
      });

      if (!res.ok) throw new Error('Erreur réseau');

      const data = await res.json();

      if (!data || data.length === 0) {
        this.searchMessage =
          'Aucun résultat. Essayez une adresse plus précise (ex: "Sonfonia, Conakry").';
        this.searchError = true;
        return;
      }

      const place = data[0];
      const lat = Number(parseFloat(place.lat));
      const lon = Number(parseFloat(place.lon));

      this.form.latitude = lat;
      this.form.longitude = lon;
      this.gpsAccuracy = null;

      if (this.map) {
        if (!this.marker) {
          this.marker = L.marker([lat, lon], {
            draggable: true,
            icon: this.getCustomIcon(),
          }).addTo(this.map);

          this.marker.on('dragend', () => {
            const pos = this.marker!.getLatLng();
            this.form.latitude = Number(pos.lat);
            this.form.longitude = Number(pos.lng);
            this.circle?.setLatLng([pos.lat, pos.lng]);
            this.reverseGeocode(pos.lat, pos.lng);
            this.cdr.markForCheck();
          });
        } else {
          this.marker.setLatLng([lat, lon]);
        }

        if (!this.circle) {
          this.circle = L.circle([lat, lon], {
            radius: this.form.rayonM ?? 100,
            color: '#0066B3',
            fillColor: '#0066B3',
            fillOpacity: 0.15,
            weight: 2,
            dashArray: '5, 5',
          }).addTo(this.map);
        } else {
          this.circle.setLatLng([lat, lon]);
        }

        this.map.setView([lat, lon], 16);
      }

      this.searchMessage = `📍 ${place.display_name}`;
      this.searchError = false;

    } catch (e: any) {
      console.error(e);
      this.searchMessage = 'Erreur lors de la recherche. Réessayez.';
      this.searchError = true;

    } finally {
      this.searching = false;
      this.cdr.markForCheck();
    }
  }

  // ============================================================
  // REVERSE GEOCODE
  // ============================================================

  private async reverseGeocode(lat: number, lng: number): Promise<void> {
    try {
      const url =
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;

      const res = await fetch(url, {
        headers: { 'Accept': 'application/json' }
      });

      if (!res.ok) return;

      const data = await res.json();

      if (data?.display_name) {
        this.searchMessage = `📍 ${data.display_name}`;
        this.searchError = false;
        this.gpsAccuracy = null;
        this.cdr.markForCheck();
      }
    } catch {
      // Erreur silencieuse
    }
  }

  // ============================================================
  // RAYON DU CERCLE
  // ============================================================

  updateCircleRadius(radius: number): void {
    this.form.rayonM = radius;

    if (this.circle) {
      this.circle.setRadius(radius || 100);
    }

    this.cdr.markForCheck();
  }

  // ============================================================
  // CARTE
  // ============================================================

  private getCustomIcon(): L.DivIcon {
    return L.divIcon({
      className: 'custom-leaflet-marker',
      html: `
        <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24"
          fill="#0066B3" stroke="#fff" stroke-width="1.5"
          stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
          <circle cx="12" cy="10" r="3" fill="#fff"/>
        </svg>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 40],
      popupAnchor: [0, -40],
    });
  }

  private initMap(): void {
    if (this.map) {
      this.map.invalidateSize();
      return;
    }

    const el = document.getElementById('bien-map');

    if (!el) {
      setTimeout(() => this.initMap(), 200);
      return;
    }

    const defaultLat = 9.6412;
    const defaultLng = -13.5784;

    const centerLat = this.form.latitude ?? defaultLat;
    const centerLng = this.form.longitude ?? defaultLng;
    const zoom = this.form.latitude ? 16 : 12;

    this.map = L.map('bien-map', {
      scrollWheelZoom: false,
    }).setView([centerLat, centerLng], zoom);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    }).addTo(this.map);

    const customIcon = this.getCustomIcon();

    if (this.form.latitude != null && this.form.longitude != null) {
      this.circle = L.circle(
        [this.form.latitude, this.form.longitude],
        {
          radius: this.form.rayonM ?? 100,
          color: '#0066B3',
          fillColor: '#0066B3',
          fillOpacity: 0.15,
          weight: 2,
          dashArray: '5, 5',
        }
      ).addTo(this.map);

      this.marker = L.marker(
        [this.form.latitude, this.form.longitude],
        {
          draggable: true,
          icon: customIcon,
        }
      ).addTo(this.map);

      this.marker.on('dragend', () => {
        const pos = this.marker!.getLatLng();
        this.form.latitude = Number(pos.lat);
        this.form.longitude = Number(pos.lng);
        this.circle?.setLatLng([pos.lat, pos.lng]);
        this.reverseGeocode(pos.lat, pos.lng);
        this.cdr.markForCheck();
      });
    }

    // Clic sur la carte
    this.map.on('click', (e: L.LeafletMouseEvent) => {
      this.form.latitude = Number(e.latlng.lat);
      this.form.longitude = Number(e.latlng.lng);

      if (!this.marker) {
        this.marker = L.marker(
          [e.latlng.lat, e.latlng.lng],
          {
            draggable: true,
            icon: customIcon,
          }
        ).addTo(this.map!);

        this.marker.on('dragend', () => {
          const pos = this.marker!.getLatLng();
          this.form.latitude = Number(pos.lat);
          this.form.longitude = Number(pos.lng);
          this.circle?.setLatLng([pos.lat, pos.lng]);
          this.reverseGeocode(pos.lat, pos.lng);
          this.cdr.markForCheck();
        });
      } else {
        this.marker.setLatLng([e.latlng.lat, e.latlng.lng]);
      }

      if (!this.circle) {
        this.circle = L.circle(
          [e.latlng.lat, e.latlng.lng],
          {
            radius: this.form.rayonM ?? 100,
            color: '#0066B3',
            fillColor: '#0066B3',
            fillOpacity: 0.15,
            weight: 2,
            dashArray: '5, 5',
          }
        ).addTo(this.map!);
      } else {
        this.circle.setLatLng([e.latlng.lat, e.latlng.lng]);
      }

      this.reverseGeocode(e.latlng.lat, e.latlng.lng);
      this.cdr.markForCheck();
    });

    setTimeout(() => this.map?.invalidateSize(), 200);
    setTimeout(() => this.map?.invalidateSize(), 400);
    setTimeout(() => this.map?.invalidateSize(), 600);
  }

  private destroyMap(): void {
    this.map?.remove();
    this.map = undefined;
    this.marker = undefined;
    this.circle = undefined;
  }

  // ============================================================
  // MÉDIAS — IMAGE PRINCIPALE
  // ============================================================

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      this.formMessage = 'Veuillez sélectionner une image valide.';
      input.value = '';
      this.cdr.markForCheck();
      return;
    }

    this.selectedImage = file;
    this.formMessage = '';

    const reader = new FileReader();

    reader.onload = () => {
      this.imagePreview = reader.result as string;
      this.cdr.markForCheck();
    };

    reader.onerror = () => {
      this.formMessage = 'Impossible de lire cette image.';
      this.cdr.markForCheck();
    };

    reader.readAsDataURL(file);
    this.cdr.markForCheck();
  }

  // ============================================================
  // MÉDIAS — AUTRES PHOTOS
  // ============================================================

  onPhotosSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);

    if (files.length === 0) return;

    const imagesValides = files.filter(file =>
      file.type.startsWith('image/')
    );

    if (imagesValides.length !== files.length) {
      this.formMessage =
        'Certains fichiers sélectionnés ne sont pas des images.';
    } else {
      this.formMessage = '';
    }

    this.selectedPhotos = [
      ...this.selectedPhotos,
      ...imagesValides
    ];

    input.value = '';
    this.cdr.markForCheck();
  }

  // ============================================================
  // MÉDIAS — VIDÉOS
  // ============================================================

  onVideosSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);

    if (files.length === 0) return;

    const videosValides = files.filter(file =>
      file.type.startsWith('video/')
    );

    if (videosValides.length !== files.length) {
      this.formMessage =
        'Certains fichiers sélectionnés ne sont pas des vidéos.';
    } else {
      this.formMessage = '';
    }

    this.selectedVideos = [
      ...this.selectedVideos,
      ...videosValides
    ];

    input.value = '';
    this.cdr.markForCheck();
  }

  // ============================================================
  // ENREGISTREMENT
  // ============================================================

  async onSubmit(): Promise<void> {
    if (
      !this.form.title ||
      !this.form.city ||
      !this.form.surfaceM2 ||
      !this.form.priceGnf ||
      !this.form.status
    ) {
      this.formMessage = 'Veuillez remplir les champs obligatoires.';
      this.cdr.markForCheck();
      return;
    }

    if (
      this.form.latitude == null ||
      this.form.longitude == null
    ) {
      this.formMessage =
        'Veuillez indiquer la position du bien (GPS, recherche ou clic sur la carte).';
      this.cdr.markForCheck();
      return;
    }

    if (!this.isEditMode && !this.selectedImage) {
      this.formMessage = 'Veuillez sélectionner une image principale.';
      this.cdr.markForCheck();
      return;
    }

    this.saving = true;
    this.formMessage = '';
    this.cdr.markForCheck();

    try {
      // === UPLOAD IMAGE PRINCIPALE ===

      let imageUrl = this.bienToEdit?.imageUrl ?? '';

      if (this.selectedImage) {
        const uploaded = await this.bienService.uploadFile(
          this.selectedImage,
          'biens-photos'
        );

        if (!uploaded) {
          throw new Error('Erreur upload image principale.');
        }

        imageUrl = uploaded;
      }

      // === UPLOAD AUTRES PHOTOS ===

      const photoUrls: string[] = this.bienToEdit?.photoUrls
        ? [...this.bienToEdit.photoUrls]
        : [];

      for (const file of this.selectedPhotos) {
        const url = await this.bienService.uploadFile(
          file,
          'biens-photos'
        );

        if (url) photoUrls.push(url);
      }

      // === UPLOAD VIDÉOS ===

      const videoUrls: { src: string; thumb?: string }[] =
        this.bienToEdit?.videoUrls
          ? [...this.bienToEdit.videoUrls]
          : [];

      for (const file of this.selectedVideos) {
        const url = await this.bienService.uploadFile(
          file,
          'biens-videos'
        );

        if (url) videoUrls.push({ src: url });
      }

      // === PAYLOAD ===

      const payload: CreateBienDto = {
        title: this.form.title,
        city: this.form.city,
        typeBien: this.form.typeBien,
        surfaceM2: Number(this.form.surfaceM2),
        priceGnf: Number(this.form.priceGnf),
        imageUrl,
        imageAlt: this.form.imageAlt,
        photoUrls,
        videoUrls,
        latitude: this.form.latitude,
        longitude: this.form.longitude,
        rayonM: this.form.rayonM,
        status: this.form.status as BienStatus,
        publicationStatus:
          this.bienToEdit?.publicationStatus ?? 'DRAFT',
      };

      for (const champ of this.champsDisponibles) {
        const value = (this.form as any)[champ.key];

        if (
          value !== undefined &&
          value !== null &&
          value !== ''
        ) {
          (payload as any)[champ.key] = value;
        }
      }

      // === CREATE OU UPDATE ===

      let result: Bien | null;

      if (this.isEditMode && this.bienToEdit) {
        result = await this.bienService.update(
          this.bienToEdit.id,
          payload
        );
      } else {
        result = await this.bienService.create(payload);
      }

      if (!result) {
        throw new Error("Erreur lors de l'enregistrement.");
      }

      this.saved.emit(result);
      this.close();

    } catch (err: any) {
      console.error(err);
      this.formMessage = err.message ?? 'Erreur enregistrement.';

    } finally {
      this.saving = false;
      this.cdr.markForCheck();
    }
  }

  // ============================================================
  // FERMER LE FORMULAIRE
  // ============================================================

  close(): void {
    this.closed.emit();
    this.bienToEdit = null;
  }
}
