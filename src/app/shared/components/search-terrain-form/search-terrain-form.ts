import { Component, HostListener, ElementRef, ViewChild, Output, EventEmitter } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

export interface SearchFilters {
  location: string;
  type: string;
  budget: string;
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

  cities = ['Conakry', 'Dubréka', 'Kipé', 'Matoto', 'Sonfonia', 'Kagbélen', 'Kassa'];
  types = ['Terrain résidentiel', 'Terrain commercial', 'Terrain à aménager', 'Terrain agricole'];
  surfaces = ['Moins de 500 m²', '500 - 1 000 m²', '1 000 - 2 500 m²', '2 500 - 5 000 m²', '5 000 m² et +'];
  prices = ['Moins de 500 M GNF', '500 M - 1 Md GNF', '1 Md - 2 Mds GNF', '2 Mds - 5 Mds GNF', 'Plus de 5 Mds GNF'];

  selectedCity = '';
  selectedType = '';
  selectedSurface = '';
  selectedPrice = '';

  openDropdown: string | null = null;
  upDropdowns: string[] = []; 

  searchCity = '';
  searchType = '';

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

    // On attend que le DOM soit rendu (le @if doit s'afficher)
    setTimeout(() => {
      const trigger = event.target as HTMLElement;
      const dropdown = trigger.closest('.custom-select');
      if (!dropdown) return;

      // On cible le menu qui vient d'être créé
      const menu = dropdown.querySelector('.custom-select__options') as HTMLElement;
      if (!menu) return;

      const menuRect = menu.getBoundingClientRect();
      const spaceBelow = window.innerHeight - menuRect.bottom;
      const spaceAbove = menuRect.top;
      
      // Calcul de la place nécessaire
      const dropdownHeight = Math.min(menu.scrollHeight, 320); 

      // Si on n'a pas la place en bas ET qu'on a plus de place en haut
      if (spaceBelow < dropdownHeight && spaceAbove > dropdownHeight) {
        if (!this.upDropdowns.includes(field)) {
          this.upDropdowns.push(field);
        }
      } else {
        this.upDropdowns = this.upDropdowns.filter(f => f !== field);
      }
    }, 10); // 10ms suffisent pour que le DOM apparaisse
  }

  selectOption(field: string, value: string, event: Event): void {
    event.stopPropagation();
    if (field === 'city') this.selectedCity = value;
    if (field === 'type') this.selectedType = value;
    if (field === 'surface') this.selectedSurface = value;
    if (field === 'price') this.selectedPrice = value;
    this.openDropdown = null;
  }

  get filteredCities(): string[] {
    return this.cities.filter(c => c.toLowerCase().includes(this.searchCity.toLowerCase()));
  }

  get filteredTypes(): string[] {
    return this.types.filter(t => t.toLowerCase().includes(this.searchType.toLowerCase()));
  }

  onSubmit(event: Event): void {
    event.preventDefault();

    this.search.emit({
      location: this.selectedCity,
      type: this.selectedType,
      budget: this.selectedPrice
    });
  }
}