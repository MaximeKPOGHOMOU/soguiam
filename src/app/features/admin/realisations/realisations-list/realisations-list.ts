// src/app/features/admin/realisations/realisations-list/realisations-list.ts
import { Component, inject, OnInit, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RealisationsService } from '../../../../shared/services/realisations.service';
import { ToastService } from '../../../../shared/services/toasts.service';
import {
  Realisation,
  RealisationStatus,
  RealisationCategory,
  RealisationFilterStatut,
  REALISATION_CATEGORIES
} from '../../../../shared/models/realisation.model';

@Component({
  selector: 'app-realisations-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './realisations-list.html',
  styleUrl: './realisations-list.css'
})
export class RealisationsListComponent implements OnInit {

  private service = inject(RealisationsService);
  private toast = inject(ToastService);

  // ============================================================
  // STATE
  // ============================================================
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly realisations = signal<Realisation[]>([]);

  readonly filterStatut = signal<RealisationFilterStatut>('ALL');
  readonly search = signal('');

  readonly showModal = signal(false);
  readonly editing = signal<Realisation | null>(null);
  readonly saving = signal(false);
  readonly busyIds = signal<Set<number>>(new Set());

  // Upload d'images
  readonly uploadingCover = signal(false);
  readonly uploadingImage = signal(false);

  // ============================================================
  // AFFICHAGE PROGRESSIF
  // ============================================================
  readonly pageSize = signal(4);
  readonly visibleCount = signal(4);

  // ============================================================
  // CATÉGORIES (depuis le model)
  // ============================================================
  readonly categories = REALISATION_CATEGORIES;

  // ============================================================
  // FORM
  // ============================================================
  form = this.emptyForm();

  private emptyForm() {
    return {
      title: '',
      slug: '',
      description: '',
      location: '',
      category: 'LOTISSEMENT' as RealisationCategory,
      status: 'EN_COURS' as RealisationStatus,
      start_date: '',
      completion_date: '',
      image_url: '',
      cover_image: '',
      is_published: false
    };
  }

  // ============================================================
  // COMPUTED
  // ============================================================
  readonly filtered = computed(() => {
    const f = this.filterStatut();
    const q = this.search().trim().toLowerCase();
    let list = this.realisations();

    if (f === 'BROUILLON') {
      list = list.filter(r => !r.is_published);
    } else if (f !== 'ALL') {
      list = list.filter(r => r.status === f);
    }

    if (q) {
      list = list.filter(r => {
        const title = (r.title ?? '').toLowerCase();
        const slug = (r.slug ?? '').toLowerCase();
        const loc = (r.location ?? '').toLowerCase();
        const cat = (r.category ?? '').toLowerCase();
        return title.includes(q) || slug.includes(q) ||
               loc.includes(q) || cat.includes(q);
      });
    }

    return list;
  });

  readonly totalFiltered = computed(() => this.filtered().length);

  readonly paginatedRealisations = computed(() =>
    this.filtered().slice(0, this.visibleCount())
  );

  readonly pagination = computed(() => {
    const total = this.totalFiltered();
    const visible = Math.min(this.visibleCount(), total);
    return {
      total,
      visible,
      hasMore: visible < total,
      remaining: Math.max(0, total - visible)
    };
  });

  readonly stats = computed(() => {
    const list = this.realisations();
    return {
      total:   list.length,
      enCours: list.filter(r => r.status === 'EN_COURS').length,
      termine: list.filter(r => r.status === 'TERMINE').length,
      aVenir:  list.filter(r => r.status === 'A_VENIR').length
    };
  });

  constructor() {
    // Reset de la pagination quand filtres ou recherche changent
    effect(() => {
      this.filterStatut();
      this.search();
      this.visibleCount.set(4);
    });
  }

  // ============================================================
  // LIFECYCLE
  // ============================================================
  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const data = await this.service.list();
      this.realisations.set(data);
    } catch (e: any) {
      this.error.set(e?.message ?? 'Erreur de chargement');
    } finally {
      this.loading.set(false);
    }
  }

  // ============================================================
  // FILTRES & RECHERCHE
  // ============================================================
  setStatut(s: RealisationFilterStatut): void {
    this.filterStatut.set(s);
  }

  onSearchInput(e: Event): void {
    this.search.set((e.target as HTMLInputElement).value);
  }

  // ============================================================
  // AFFICHAGE PROGRESSIF
  // ============================================================
  showMore(): void {
    this.visibleCount.update(n => n + this.pageSize());
  }

  showAll(): void {
    this.visibleCount.set(this.totalFiltered());
  }

  collapse(): void {
    this.visibleCount.set(this.pageSize());
    this.scrollToList();
  }

  private scrollToList(): void {
    setTimeout(() => {
      document.querySelector('.rl__list')?.scrollIntoView({
        behavior: 'smooth', block: 'start'
      });
    }, 40);
  }

  // ============================================================
  // MODAL
  // ============================================================
  openCreate(): void {
    this.editing.set(null);
    this.form = this.emptyForm();
    this.showModal.set(true);
  }

  openEdit(r: Realisation): void {
    this.editing.set(r);
    this.form = {
      title: r.title ?? '',
      slug: r.slug ?? '',
      description: r.description ?? '',
      location: r.location ?? '',
      category: (r.category ?? 'LOTISSEMENT') as RealisationCategory,
      status: r.status ?? 'EN_COURS',
      start_date: r.start_date ? r.start_date.slice(0, 10) : '',
      completion_date: r.completion_date ? r.completion_date.slice(0, 10) : '',
      image_url: r.image_url ?? '',
      cover_image: r.cover_image ?? '',
      is_published: r.is_published ?? false
    };
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.editing.set(null);
    this.form = this.emptyForm();
  }

  // ============================================================
  // SLUG AUTO
  // ============================================================
  autoSlug(): void {
    if (this.form.slug.trim()) return;
    this.form.slug = this.service.slugify(this.form.title);
  }

  // ============================================================
  // UPLOAD D'IMAGES
  // ============================================================
  async onCoverUpload(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.uploadingCover.set(true);
    try {
      const url = await this.service.uploadImage(file, 'covers');
      this.form.cover_image = url;
      this.toast.show('Image uploadée', 'La couverture a été mise à jour.', 'success');
    } catch (e: any) {
      this.toast.show('Erreur upload', e?.message ?? 'Upload impossible.', 'error');
    } finally {
      this.uploadingCover.set(false);
      input.value = ''; // permet de re-sélectionner le même fichier
    }
  }

  async onImageUpload(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.uploadingImage.set(true);
    try {
      const url = await this.service.uploadImage(file, 'images');
      this.form.image_url = url;
      this.toast.show('Image uploadée', '', 'success');
    } catch (e: any) {
      this.toast.show('Erreur upload', e?.message ?? 'Upload impossible.', 'error');
    } finally {
      this.uploadingImage.set(false);
      input.value = '';
    }
  }

  async removeImage(which: 'cover' | 'image'): Promise<void> {
    const url = which === 'cover' ? this.form.cover_image : this.form.image_url;
    if (!url) return;

    // Supprime de Supabase Storage (uniquement si c'est notre bucket)
    try {
      await this.service.deleteImage(url);
    } catch {
      // Pas grave si l'image n'est pas dans notre bucket (ex: URL externe)
    }

    if (which === 'cover') {
      this.form.cover_image = '';
    } else {
      this.form.image_url = '';
    }
  }

  // ============================================================
  // SAVE
  // ============================================================
  async save(): Promise<void> {
    if (!this.form.title.trim()) {
      this.toast.show('Champs requis', 'Le titre est obligatoire.', 'error');
      return;
    }

    this.saving.set(true);

    // Slug auto si vide
    if (!this.form.slug.trim()) {
      this.form.slug = this.service.slugify(this.form.title);
    }

    const dto = {
      title: this.form.title.trim(),
      slug: this.form.slug.trim(),
      description: this.form.description.trim() || null,
      location: this.form.location.trim() || null,
      category: this.form.category || 'LOTISSEMENT',
      status: this.form.status,
      start_date: this.form.start_date || null,
      completion_date: this.form.completion_date || null,
      image_url: this.form.image_url.trim() || null,
      cover_image: this.form.cover_image.trim() || null,
      is_published: this.form.is_published
    };

    const wasEditing = !!this.editing();
    const editingId = this.editing()?.id;

    try {
      // Vérif unicité du slug
      const exists = await this.service.slugExists(dto.slug, editingId);
      if (exists) {
        this.toast.show(
          'Slug déjà utilisé',
          'Ce slug existe déjà. Choisissez-en un autre.',
          'error'
        );
        this.saving.set(false);
        return;
      }

      if (wasEditing && editingId) {
        await this.service.update(editingId, dto);
        this.toast.show(
          'Réalisation modifiée',
          'Les informations ont été mises à jour.',
          'success'
        );
      } else {
        await this.service.create(dto);
        this.toast.show(
          'Réalisation créée',
          'Elle est prête à être publiée.',
          'success'
        );
      }

      this.closeModal();
      await this.load();
    } catch (e: any) {
      this.toast.show('Erreur', e?.message ?? 'Enregistrement impossible.', 'error');
    } finally {
      this.saving.set(false);
    }
  }

  // ============================================================
  // TOGGLE PUBLICATION
  // ============================================================
  async togglePublish(r: Realisation, e: Event): Promise<void> {
    const newValue = (e.target as HTMLInputElement).checked;
    this.markBusy(r.id, true);
    try {
      await this.service.setPublished(r.id, newValue);

      this.realisations.update(list =>
        list.map(x => x.id === r.id ? { ...x, is_published: newValue } : x)
      );

      this.toast.show(
        newValue ? 'Publiée' : 'Dépubliée',
        newValue
          ? `"${r.title}" est en ligne.`
          : `"${r.title}" repasse en brouillon.`,
        'success'
      );
    } catch (err: any) {
      (e.target as HTMLInputElement).checked = !newValue; // rollback UI
      this.toast.show('Erreur', err?.message ?? 'Action impossible.', 'error');
    } finally {
      this.markBusy(r.id, false);
    }
  }

  // ============================================================
  // DELETE
  // ============================================================
  async delete(r: Realisation): Promise<void> {
    if (!confirm(`Supprimer définitivement "${r.title}" ?`)) return;
    try {
      await this.service.delete(r.id);
      await this.load();
      this.toast.show('Réalisation supprimée', '', 'success');
    } catch (e: any) {
      this.toast.show('Erreur', e?.message ?? 'Suppression impossible.', 'error');
    }
  }

  // ============================================================
  // HELPERS UI
  // ============================================================
  formatDateOnly(d: string): string {
    try {
      return new Date(d).toLocaleDateString('fr-FR', {
        day: '2-digit', month: 'short', year: 'numeric'
      });
    } catch { return d; }
  }

  statutLabel(s: RealisationStatus): string {
    return this.service.statutLabel(s);
  }

  statutClass(s: RealisationStatus): string {
    return 'badge badge--' + s.toLowerCase().replace('_', '-');
  }

  categoryLabel(value: string | null): string {
    return this.service.categoryLabel(value);
  }

  private markBusy(id: number, busy: boolean): void {
    this.busyIds.update(set => {
      const next = new Set(set);
      busy ? next.add(id) : next.delete(id);
      return next;
    });
  }
} 