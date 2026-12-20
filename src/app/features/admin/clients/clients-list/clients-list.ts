import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ClientsService } from '../../../../shared/services/clients.service';
import { Client } from '../../../../shared/models/client.model';
import { ClientFormComponent } from '../client-form/client-form';

@Component({
  selector: 'app-clients-list',
  standalone: true,
  imports: [CommonModule, ClientFormComponent],   // ✅ ajout
  templateUrl: './clients-list.html',
  styleUrl: './clients-list.scss'
})
export class ClientsListComponent implements OnInit {

  private clientsService = inject(ClientsService);

  readonly clients = this.clientsService.clients;
  readonly loading = this.clientsService.loading;
  readonly error = this.clientsService.error;

  readonly search = signal('');
  readonly deletingId = signal<string | null>(null);

  // ✅ état de la modale
  readonly showForm = signal(false);
  readonly clientToEdit = signal<Client | null>(null);

  readonly filtered = computed<Client[]>(() => {
    const q = this.search().trim().toLowerCase();
    if (!q) return this.clients();
    return this.clients().filter(c =>
      (c.nom ?? '').toLowerCase().includes(q) ||
      (c.prenom ?? '').toLowerCase().includes(q) ||
      (c.email ?? '').toLowerCase().includes(q) ||
      (c.telephone ?? '').toLowerCase().includes(q) ||
      (c.ville ?? '').toLowerCase().includes(q)
    );
  });

  async ngOnInit(): Promise<void> {
    await this.clientsService.list();
  }

  onSearch(e: Event): void {
    this.search.set((e.target as HTMLInputElement).value);
  }

  // ✅ Ouvre la modale en mode création
  openCreate(): void {
    this.clientToEdit.set(null);
    this.showForm.set(true);
  }

  // ✅ Ouvre la modale en mode édition
  openEdit(c: Client): void {
    this.clientToEdit.set(c);
    this.showForm.set(true);
  }

  // ✅ Modale fermée
  onFormClosed(): void {
    this.showForm.set(false);
    this.clientToEdit.set(null);
  }

  // ✅ Client enregistré (create ou update)
  async onClientSaved(client: Client): Promise<void> {
    // Recharge la liste depuis Supabase
    await this.clientsService.list();
    this.showForm.set(false);
    this.clientToEdit.set(null);
  }

  async onDelete(c: Client): Promise<void> {
    if (!c.id) return;
    if (!confirm(`Supprimer le client "${c.nom}" ?`)) return;

    this.deletingId.set(c.id);
    try {
      await this.clientsService.remove(c.id);
      this.clients.update((list: Client[]) =>
        list.filter((x: Client) => x.id !== c.id)
      );
    } catch (e: any) {
      alert(e?.message ?? 'Erreur suppression');
    } finally {
      this.deletingId.set(null);
    }
  }
}