import { Component, OnInit, signal, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { HeroComponent } from '../../../shared/components/hero/hero';
import { AdvantagesBarComponent } from '../../../shared/components/advantages-bar/advantages-bar';
import { PropertyCardComponent } from '../../../shared/components/property-card/property-card';
import { ProjectsBlockComponent } from '../../../shared/components/projects-block/projects-block';
import { RealisationsCarouselComponent } from '../../../shared/components/realisations-carousel/realisations-carousel';
import { ValuesSectionComponent } from '../../../shared/components/values-section/values-section';
import { SectionDividerComponent } from '../../../shared/components/section-divider/section-divider';
import { ServicesSectionComponent } from '../../../shared/components/services-section/services-section';
import { ContactSectionComponent } from '../../../shared/components/contact-section/contact-section';
import { ProcessSectionComponent } from '../../../shared/components/process-section/process-section';
import { CtaProjectComponent } from '../cta-project/cta-project';
// ✅ Après
import { TemoignagesSectionComponent } from '../../../shared/components/temoignages-section/temoignages-section';
import { Bien } from '../../../shared/models/bien.model';
import { BienService } from '../../../shared/services/bien.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    RouterLink,
    HeroComponent,
    AdvantagesBarComponent,
    PropertyCardComponent,
    ProjectsBlockComponent,
    // RealisationsCarouselComponent,
    ValuesSectionComponent,
    TemoignagesSectionComponent,               // ✅ corrigé
    SectionDividerComponent,
    ServicesSectionComponent,
    ProcessSectionComponent,
    CtaProjectComponent,
    ContactSectionComponent
  ],
  templateUrl: './home.html',
  styleUrl: './home.scss'
})
export class HomeComponent implements OnInit {

  private bienService = inject(BienService);

  readonly biens = signal<Bien[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.rechargerBiens();
  }

  async rechargerBiens(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const data = await this.bienService.listPublished();
      this.biens.set(data.slice(0, 8));
    } catch (e) {
      console.error('Erreur de récupération des biens :', e);
      this.biens.set([]);
      this.error.set(
        'La connexion au serveur a échoué. Vérifiez votre connexion Internet puis réessayez.'
      );
    } finally {
      this.loading.set(false);
    }
  }
}