import { Component, OnInit, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BienService } from '../../../../shared/services/bien.service';
import {
  Bien, BienType, BienStatus, LABELS_STATUS
} from '../../../../shared/models/bien.model';
import { BienFormComponent } from '../bien-form/bien-form';
import { ToastService } from '../../../../shared/services/toasts.service';
import {
  ConfirmDialogComponent, ConfirmReason
} from '../../../../shared/components/confirm-dialog/confirm-dialog';

@Component({
  selector: 'app-biens-list',
  standalone: true,
  imports: [CommonModule, RouterLink, BienFormComponent, ConfirmDialogComponent],
  templateUrl: './biens-list.html',
  styleUrl: './biens-list.scss'
})
export class BiensListComponent implements OnInit {
  private bienService = inject(BienService);
  private toast = inject(ToastService);

  readonly biens = signal<Bien[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly busyId = signal<number | null>(null);

  /** Exposé au template pour afficher les libellés */
  readonly LABELS_STATUS = LABELS_STATUS;

  isModalOpen = false;
  bienToEdit: Bien | null = null;

  // ============================================================
  // ✅ RECHERCHE
  // ============================================================
  readonly search = signal('');

  readonly filteredBiens = computed<Bien[]>(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.biens();

    return this.biens().filter((b: Bien) =>
      (b.title ?? '').toLowerCase().includes(q) ||
      (b.city ?? '').toLowerCase().includes(q) ||
      (b.typeBien ?? '').toLowerCase().includes(q) ||
      (b.status ?? '').toLowerCase().includes(q) ||
      (String(b.priceGnf ?? '')).includes(q)
    );
  });

  // ============================================================
  // BOÎTE DE CONFIRMATION
  // ============================================================
  isConfirmOpen = false;
  confirmTitle = '';
  confirmMessage = '';
  confirmLabel = 'Confirmer';
  confirmDanger = false;
  confirmShowReasons = false;
  pendingBien: Bien | null = null;

  async ngOnInit(): Promise<void> {
    await this.loadBiens();
  }

  // ============================================================
  // CHARGEMENT
  // ============================================================

  async loadBiens(): Promise<void> {
    try {
      this.loading.set(true);
      this.error.set(null);
      const data = await this.bienService.list();
      this.biens.set(data);
    } catch (e) {
      console.error(e);
      this.error.set('Erreur lors du chargement des biens.');
    } finally {
      this.loading.set(false);
    }
  }

  // ============================================================
  // ✅ RECHERCHE (handler input)
  // ============================================================

  onSearch(e: Event): void {
    this.search.set((e.target as HTMLInputElement).value);
  }

  // ============================================================
  // MODAL FORMULAIRE
  // ============================================================

  openModal(): void {
    this.bienToEdit = null;
    this.isModalOpen = true;
  }

  editBien(bien: Bien): void {
    this.bienToEdit = { ...bien };
    this.isModalOpen = true;
  }

  closeModal(): void {
    this.isModalOpen = false;
    this.bienToEdit = null;
  }

  onBienSaved(bien: Bien): void {
    const wasEdit = !!this.bienToEdit;
    this.isModalOpen = false;
    this.bienToEdit = null;

    if (wasEdit) {
      this.biens.update(list => list.map(b => b.id === bien.id ? bien : b));
      this.toast.show('Bien modifié', `"${bien.title}" a été mis à jour.`, 'success');
    } else {
      this.biens.update(list => [bien, ...list]);
      this.toast.show(
        'Bien ajouté !',
        'Le bien est enregistré comme brouillon. Publiez-le depuis la liste.',
        'info'
      );
    }
  }

  // ============================================================
  // PUBLIER (action directe)
  // ============================================================

  async publish(bien: Bien): Promise<void> {
    if (this.busyId() === bien.id) return;
    this.busyId.set(bien.id);

    try {
      const updated = await this.bienService.publish(bien.id);
      if (updated) {
        this.biens.update(list => list.map(b => b.id === bien.id ? updated : b));
        this.toast.show('Bien publié', `"${bien.title}" est maintenant visible sur la vitrine.`, 'success');
      }
    } catch (e: any) {
      console.error(e);
      this.toast.show('Erreur', e?.message ?? 'Publication impossible.', 'error');
    } finally {
      this.busyId.set(null);
    }
  }

  // ============================================================
  // DÉPUBLIER (avec confirmation + raison)
  // ============================================================

  /** Ouvre la boîte de confirmation avec les raisons */
  askUnpublish(bien: Bien): void {
    this.confirmTitle = 'Retirer de la vitrine';
    this.confirmMessage = `Le bien "${bien.title}" sera masqué de la vitrine. Indiquez la raison.`;
    this.confirmLabel = 'Retirer';
    this.confirmDanger = false;
    this.confirmShowReasons = true;
    this.pendingBien = bien;
    this.isConfirmOpen = true;
  }

  /** Reçoit la raison choisie ('ACHETE' | 'LOUE' | '') */
  async onConfirm(reason: ConfirmReason): Promise<void> {
    const bien = this.pendingBien;
    this.closeConfirm();

    if (!bien || !reason) return;

    await this.doUnpublishWithReason(bien, reason);
  }

  /** Ferme la boîte de confirmation */
  closeConfirm(): void {
    this.isConfirmOpen = false;
    this.confirmShowReasons = false;
    this.pendingBien = null;
  }

  /** Action réelle : dépublier + changer le statut */
  private async doUnpublishWithReason(bien: Bien, reason: ConfirmReason): Promise<void> {
    if (this.busyId() === bien.id) return;
    this.busyId.set(bien.id);

    try {
      // 1) Dépublier
      await this.bienService.unpublish(bien.id);

      // 2) Changer le statut commercial
      const newStatus: BienStatus = reason === 'ACHETE' ? 'VENDU' : 'LOUE';
      const updated = await this.bienService.update(bien.id, { status: newStatus });

      if (updated) {
        this.biens.update(list => list.map(b => b.id === bien.id ? updated : b));
        this.toast.show(
          'Bien retiré',
          `"${bien.title}" a été marqué comme ${reason === 'ACHETE' ? 'vendu' : 'loué'} et retiré de la vitrine.`,
          'success'
        );
      }
    } catch (e: any) {
      console.error(e);
      this.toast.show('Erreur', e?.message ?? 'Dépublication impossible.', 'error');
    } finally {
      this.busyId.set(null);
    }
  }

  // ============================================================
  // HELPERS
  // ============================================================

  labelType(type: BienType): string {
    const map: Record<BienType, string> = {
      TERRAIN: 'Terrain',
      APPARTEMENT: 'Appartement',
      MAISON: 'Maison',
      VILLA: 'Villa',
      BUREAU: 'Bureau',
      MAGASIN: 'Magasin',
    };
    return map[type] ?? type;
  }
}