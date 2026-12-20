import { Component, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { NAV_ITEMS } from '../../data/mock-navigation';
import { NavItem } from '../../models/nav-item.model';
import { PopupService } from '../../services/popup.service';


@Component({
  selector: 'app-header-nav',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header-nav.html',
  styleUrl: './header-nav.scss'
})
export class HeaderNavComponent {
  readonly items: NavItem[] = NAV_ITEMS;
  readonly menuOpen = signal(false);
  readonly clientMenuOpen = signal(false);

  // 2. On injecte le service
  constructor(
    private router: Router,
    private popupService: PopupService 
  ) {}

  toggleMenu(): void {
    this.menuOpen.update(v => !v);
    this.syncBodyScroll();
  }

  toggleClient(): void {
    this.clientMenuOpen.update(v => !v);
    this.syncBodyScroll();
  }

  closeMenu(): void {
    this.menuOpen.set(false);
    this.clientMenuOpen.set(false);
    this.syncBodyScroll();
  }

  goToContact(): void {
    this.closeMenu();
    this.router.navigate(['/contact']);
  }

  // 3. Nouvelle méthode appelée au clic sur "Biens"
  onBiensClick(): void {
    this.popupService.triggerOpenPopup(); // Déclenche le popup
    this.closeMenu(); // Ferme le menu mobile s'il était ouvert
  }

  private syncBodyScroll(): void {
    document.body.style.overflow =
      this.menuOpen() || this.clientMenuOpen() ? 'hidden' : '';
  }
}