
import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

import { PropertyCardComponent } from '../../../shared/components/property-card/property-card';
import {
  SearchTerrainFormComponent,
  SearchFilters
} from '../../../shared/components/search-terrain-form/search-terrain-form';
import { SectionDividerComponent } from '../../../shared/components/section-divider/section-divider';

import { Bien } from '../../../shared/models/bien.model';
import { BienService } from '../../../shared/services/bien.service';

@Component({
  selector: 'app-properties',
  standalone: true,
  imports: [
    CommonModule,
    PropertyCardComponent,
    SearchTerrainFormComponent,
    SectionDividerComponent
  ],
  templateUrl: './properties.html',
  styleUrl: './properties.scss'
})
export class PropertiesComponent implements OnInit {

  private bienService = inject(BienService);

  readonly allBiens = signal<Bien[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly filters = signal<SearchFilters>({
    location: '',
    type: '',
    budget: ''
  });

  readonly biens = computed(() => {
    const f = this.filters();

    return this.allBiens().filter(b => {

      const matchLoc = !f.location ||
        b.city.toLowerCase().includes(f.location.toLowerCase()) ||
        b.title.toLowerCase().includes(f.location.toLowerCase());

      const matchBudget = !f.budget ||
        b.priceGnf <= Number(f.budget);

      const matchType = !f.type ||
        b.typeBien === f.type;

      return matchLoc && matchBudget && matchType;
    });
  });

  ngOnInit(): void {
    this.rechargerBiens();
  }

  /**
   * Récupérer les biens publiés
   */
  async rechargerBiens(): Promise<void> {

    this.loading.set(true);
    this.error.set(null);

    try {
      const data = await this.bienService.listPublished();

      this.allBiens.set(data);

    } catch (e) {
      console.error('Erreur lors du chargement des biens :', e);

      this.allBiens.set([]);

      this.error.set(
        'La connexion au serveur a échoué. Vérifiez votre connexion Internet puis réessayez.'
      );

    } finally {
      this.loading.set(false);
    }
  }

  /**
   * Recherche des biens
   */
  onSearch(filters: SearchFilters): void {
    this.filters.set(filters);
  }

  /**
   * Réinitialiser les filtres
   */
  reinitialiserRecherche(): void {
    this.filters.set({
      location: '',
      type: '',
      budget: ''
    });
  }
}
