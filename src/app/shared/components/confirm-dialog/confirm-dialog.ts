import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

/** Raison possible pour retirer un bien */
export type ConfirmReason = 'ACHETE' | 'LOUE' | '';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss'
})
export class ConfirmDialogComponent {
  @Input() visible = false;
  @Input() title = 'Confirmer';
  @Input() message = 'Êtes-vous sûr ?';
  @Input() confirmLabel = 'Confirmer';
  @Input() cancelLabel = 'Annuler';
  @Input() danger = false;

  /** Affiche les boutons radio Acheté / Loué */
  @Input() showReasons = false;

  @Output() confirmed = new EventEmitter<ConfirmReason>();
  @Output() cancelled = new EventEmitter<void>();

  /** Choix sélectionné par l'utilisateur */
  reason: ConfirmReason = '';

  onConfirm(): void {
    // Si les raisons sont requises mais qu'aucune n'est choisie → on ne valide pas
    if (this.showReasons && !this.reason) return;

    this.confirmed.emit(this.reason);
    this.reason = '';
  }

  onCancel(): void {
    this.reason = '';
    this.cancelled.emit();
  }
}