import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class PopupService {
  // Un "canal" pour dire au popup de s'ouvrir
  private openPopupSource = new Subject<void>();
  openPopup$ = this.openPopupSource.asObservable();

  triggerOpenPopup() {
    this.openPopupSource.next();
  }
}