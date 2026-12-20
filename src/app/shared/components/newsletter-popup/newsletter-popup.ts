import { Component, OnInit, OnDestroy, HostListener, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { PopupService } from '../../services/popup.service';
import { AlerteService } from '../../services/alerte.service';
import { ToastService } from '../../services/toasts.service';

@Component({
  selector: 'app-newsletter-popup',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './newsletter-popup.html',
  styleUrl: './newsletter-popup.scss'
})
export class NewsletterPopupComponent implements OnInit, OnDestroy {
  private popupService = inject(PopupService);
  private alerteService = inject(AlerteService);
  private toast = inject(ToastService);

  isVisible = false;
  isCentered = false;

  fullName = '';
  email = '';
  phoneNumber = '';
  zone = '';
  propertyType = '';
  budget = '';

  zones = ['Conakry', 'Boké', 'Kankan', 'Kindia', 'Labé', 'Mamou', 'Nzérékoré', 'Faranah'];
  propertyTypes = ['Terrain', 'Villa', 'Appartement', 'Bureau', 'Commercial'];
  budgets = ['Tous budgets', 'Moins de 500M GNF', '500M - 1M GNF', '1M - 2M GNF', '2M - 5M GNF', 'Plus de 5M GNF'];

  // ⬇️ États pour l'UX du bouton
  readonly isSending = signal(false);
  readonly isSuccess = signal(false);
  readonly errorMessage = signal<string | null>(null);

  private popupSub!: Subscription;
  private hasBeenTriggered = false;
  private scrollListener: any;
  private mobileTimer: any;

  ngOnInit() {
    this.popupSub = this.popupService.openPopup$.subscribe(() => {
      this.isCentered = false;
      this.resetState();
      this.isVisible = true;
    });

    if (window.innerWidth <= 768) {
      this.mobileTimer = setTimeout(() => this.triggerPopup(), 5000);
      this.scrollListener = this.onWindowScroll.bind(this);
      window.addEventListener('scroll', this.scrollListener);
    }
  }

  ngOnDestroy() {
    this.popupSub?.unsubscribe();
    if (this.scrollListener) window.removeEventListener('scroll', this.scrollListener);
    if (this.mobileTimer) clearTimeout(this.mobileTimer);
  }

  private triggerPopup() {
    if (this.hasBeenTriggered || this.isVisible) return;
    this.hasBeenTriggered = true;
    this.isCentered = true;
    this.resetState();
    this.isVisible = true;

    if (this.scrollListener) window.removeEventListener('scroll', this.scrollListener);
    if (this.mobileTimer) clearTimeout(this.mobileTimer);
  }

  onWindowScroll() {
    if (this.hasBeenTriggered || this.isVisible) return;
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    if ((scrollTop / docHeight) * 100 > 50) this.triggerPopup();
  }

  @HostListener('document:mouseout', ['$event'])
  onExitIntent(event: MouseEvent) {
    if (window.innerWidth <= 768) return;
    if (event.clientY <= 0 && !this.isVisible && !this.hasBeenTriggered) {
      this.hasBeenTriggered = true;
      this.isCentered = true;
      this.resetState();
      this.isVisible = true;
    }
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.isVisible) this.closePopup();
  }

  closePopup() {
    this.isVisible = false;
    this.isCentered = false;
    this.resetState();
  }

  private resetState() {
    this.isSending.set(false);
    this.isSuccess.set(false);
    this.errorMessage.set(null);
  }

  private resetForm() {
    this.fullName = '';
    this.email = '';
    this.phoneNumber = '';
    this.zone = '';
    this.propertyType = '';
    this.budget = '';
  }

  private isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  }

  async onSubscribe(): Promise<void> {
    if (this.isSending()) return;
    this.errorMessage.set(null);

    // Validation
    if (!this.fullName.trim() || !this.email.trim() || !this.zone || !this.propertyType) {
      this.errorMessage.set('Veuillez remplir le nom, l\'email, la zone et le type de bien.');
      return;
    }
    if (!this.isValidEmail(this.email)) {
      this.errorMessage.set('Adresse email invalide.');
      return;
    }

    this.isSending.set(true);
    try {
      await this.alerteService.create({
        nom_complet: this.fullName,
        email: this.email,
        telephone: this.phoneNumber || null,
        zone: this.zone,
        type_bien: this.propertyType,
        budget: this.budget || null,
      });

      this.isSuccess.set(true);
      this.toast.show(
        'Alerte créée !',
        'Vous recevrez les biens correspondants en priorité.',
        'success'
      );

      this.resetForm();

      // Ferme le popup après un court instant pour laisser voir "Alerte créée"
      setTimeout(() => this.closePopup(), 1200);
    } catch (e: any) {
      console.error(e);
      this.errorMessage.set(
        e?.message ?? "Impossible d'enregistrer l'alerte. Réessayez."
      );
    } finally {
      this.isSending.set(false);
    }
  }
}