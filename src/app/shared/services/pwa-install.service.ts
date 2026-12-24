import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class PwaInstallService {
  private deferredPrompt: any = null;

  /** Indique si l'installation peut être déclenchée, pour que les composants contrôlent l'affichage du bouton */
  readonly canInstall$ = new BehaviorSubject<boolean>(false);

  constructor() {
    window.addEventListener('beforeinstallprompt', (e: any) => {
      // Empêcher la barre d'installation par défaut du navigateur
      e.preventDefault();
      // Mettre en cache l'événement pour le déclencher manuellement plus tard
      this.deferredPrompt = e;
      this.canInstall$.next(true);
    });

    // Après l'installation, réinitialiser l'état
    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      this.canInstall$.next(false);
    });
  }

  /** Déclencher manuellement la boîte de dialogue d'installation */
  async triggerInstall(): Promise<'accepted' | 'dismissed' | null> {
    if (!this.deferredPrompt) return null;

    this.canInstall$.next(false);
    this.deferredPrompt.prompt();

    const choiceResult = await this.deferredPrompt.userChoice;
    this.deferredPrompt = null;

    return choiceResult.outcome; // 'accepted' ou 'dismissed'
  }
}