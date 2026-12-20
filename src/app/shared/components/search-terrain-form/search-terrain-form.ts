import { Component, HostListener, ElementRef, ViewChild, Output, EventEmitter, Input } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

export interface SearchFilters {
  location: string;
  type: string;      // valeur ENUM ('TERRAIN', 'APPARTEMENT'…)
  budget: string;    // libellé ('Moins de 500 M GNF')
  surface?: string;  // libellé ('500 - 1 000 m²')  ⬅️ ajouté pour hero.ts
}

interface TypeOption {
  value: string;     // valeur ENUM stockée en base
  label: string;     // texte affiché
}

@Component({
  selector: 'app-search-terrain-form',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './search-terrain-form.html',
  styleUrl: './search-terrain-form.scss'
})
export class SearchTerrainFormComponent {
  @ViewChild('formRef') formRef!: ElementRef<HTMLFormElement>;

  @Output() search = new EventEmitter<SearchFilters>();

  /** Permet au parent de préremplir (query params → filtres) */
  @Input()
  set initialFilters(f: SearchFilters | null | undefined) {
    if (!f) return;
    this.selectedCity = f.location || '';
    // f.type est un ENUM → on retrouve le label à partir de la value
    const typeObj = this.types.find(t => t.value === f.type);
    this.selectedType = typeObj?.value || '';
    this.selectedSurface = f.surface || '';
    this.selectedPrice = f.budget || '';
  }

  cities = ['Conakry', 'Dubréka', 'Kipé', 'Matoto', 'Sonfonia', 'Kagbélen', 'Kassa'];

  // ✅ Types en objets { value, label }
  types: TypeOption[] = [
    { value: 'TERRAIN',     label: 'Terrain' },
    { value: 'APPARTEMENT', label: 'Appartement' },
    { value: 'MAISON',      label: 'Maison' },
    { value: 'VILLA',       label: 'Villa' },
    { value: 'BUREAU',      label: 'Bureau' },
    { value: 'MAGASIN',     label: 'Magasin' }
  ];

  // ✅ Surfaces remises (elles avaient disparu)
  surfaces = [
    'Moins de 500 m²',
    '500 - 1 000 m²',
    '1 000 - 2 500 m²',
    '2 500 - 5 000 m²',
    '5 000 m² et +'
  ];

  prices = [
    'Moins de 500 M GNF',
    '500 M - 1 Md GNF',
    '1 Md - 2 Mds GNF',
    '2 Mds - 5 Mds GNF',
    'Plus de 5 Mds GNF'
  ];

  selectedCity = '';
  selectedType = '';       // ⬅️ stocke la VALUE enum ('TERRAIN')
  selectedSurface = '';
  selectedPrice = '';

  openDropdown: string | null = null;
  upDropdowns: string[] = [];

  searchCity = '';
  searchType = '';

  /** Label lisible du type sélectionné (pour le trigger) */
  get selectedTypeLabel(): string {
    if (!this.selectedType) return '';
    return this.types.find(t => t.value === this.selectedType)?.label ?? '';
  }

  constructor(private readonly router: Router) {}

  @HostListener('document:click', ['$event'])
  onClickOutside(event: MouseEvent): void {
    if (this.formRef && !this.formRef.nativeElement.contains(event.target as Node)) {
      this.openDropdown = null;
    }
  }

  toggleDropdown(field: string, event: Event): void {
    event.stopPropagation();

    if (this.openDropdown === field) {
      this.openDropdown = null;
      return;
    }

    this.openDropdown = field;
    if (field === 'city') this.searchCity = '';
    if (field === 'type') this.searchType = '';

    setTimeout(() => {
      const trigger = event.target as HTMLElement;
      const dropdown = trigger.closest('.custom-select');
      if (!dropdown) return;

      const menu = dropdown.querySelector('.custom-select__options') as HTMLElement;
      if (!menu) return;

      const menuRect = menu.getBoundingClientRect();
      const spaceBelow = window.innerHeight - menuRect.bottom;
      const spaceAbove = menuRect.top;
      const dropdownHeight = Math.min(menu.scrollHeight, 320);

      if (spaceBelow < dropdownHeight && spaceAbove > dropdownHeight) {
        if (!this.upDropdowns.includes(field)) this.upDropdowns.push(field);
      } else {
        this.upDropdowns = this.upDropdowns.filter(f => f !== field);
      }
    }, 10);
  }

  selectOption(field: string, value: string, event: Event): void {
    event.stopPropagation();
    if (field === 'city')    this.selectedCity = value;
    if (field === 'type')    this.selectedType = value;   // ⬅️ reçoit type.value
    if (field === 'surface') this.selectedSurface = value;
    if (field === 'price')   this.selectedPrice = value;
    this.openDropdown = null;
  }

  get filteredCities(): string[] {
    return this.cities.filter(c =>
      c.toLowerCase().includes(this.searchCity.toLowerCase())
    );
  }

  /** ✅ Filtre sur le LABEL (l'objet n'a pas toLowerCase) */
  get filteredTypes(): TypeOption[] {
    const q = this.searchType.trim().toLowerCase();
    if (!q) return this.types;
    return this.types.filter(t => t.label.toLowerCase().includes(q));
  }

  onSubmit(event: Event): void {
    event.preventDefault();

    this.search.emit({
      location: this.selectedCity,
      type: this.selectedType,       // ⬅️ déjà en ENUM
      budget: this.selectedPrice,
      surface: this.selectedSurface
    });
  }
}