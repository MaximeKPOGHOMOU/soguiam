import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { TopbarComponent } from '../../../../shared/components/topbar/topbar';
import { HeaderNavComponent } from '../../../../shared/components/header-nav/header-nav';
import { SiteFooterComponent } from '../../../../shared/components/site-footer/site-footer';
import { WhatsappFabComponent } from '../../../../shared/components/whatsapp-fab/whatsapp-fab';
import { NewsletterPopupComponent } from '../../../../shared/components/newsletter-popup/newsletter-popup';

@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    TopbarComponent,
    HeaderNavComponent,
    SiteFooterComponent,
    WhatsappFabComponent,
    NewsletterPopupComponent
  ],
  templateUrl: './public-layout.html',
  styleUrl: './public-layout.scss'
})
export class PublicLayoutComponent {}