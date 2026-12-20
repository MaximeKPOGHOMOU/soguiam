// src/app/features/admin/visites-terrain/visites-terrain/visites-terrain.ts
import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  BienVisitesService,
  VisiteTerrain,
  VisiteStatut,
  VisiteResultat
} from '../../../../shared/services/bien-visites.service';
import { SupabaseService } from '../../../../shared/services/supabase.service';

@Component({
  selector: 'app-visites-terrain',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './visites-terrain.html',
  styleUrl: './visites-terrain.css'
})
export class VisitesTerrainComponent implements OnInit {

  private service: BienVisitesService = inject(BienVisitesService);
  private supabase = inject(SupabaseService).supabase;

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly visites = signal<VisiteTerrain[]>([]);
  readonly biens = signal<any[]>([]);
  readonly clients = signal<any[]>([]);

  readonly filterStatut = signal<VisiteStatut | 'ALL'>('ALL');
  readonly search = signal('');
  readonly showModal = signal(false);
  readonly editing = signal<VisiteTerrain | null>(null);
  readonly saving = signal(false);

  form = {
    bien_id: null as number | null,
    client_id: null as string | null,
    client_nom: '',
    client_email: '',
    client_tel: '',
    date_visite: '',
    heure_visite: '10:00',
    notes: ''
  };

  readonly filtered = computed(() => {
    const f = this.filterStatut();
    const q = this.search().trim().toLowerCase();
    let list = this.visites();

    if (f !== 'ALL') list = list.filter(v => v.statut === f);

    if (q) {
      list = list.filter(v => {
        const title = (v.bien?.title ?? '').toLowerCase();
        const city  = (v.bien?.city ?? '').toLowerCase();
        const nom   = (v.client?.nom ?? v.client_nom ?? '').toLowerCase();
        const email = (v.client_email ?? '').toLowerCase();
        const tel   = (v.client_tel ?? '').toLowerCase();
        return title.includes(q) || city.includes(q) || nom.includes(q)
            || email.includes(q) || tel.includes(q);
      });
    }

    return list;
  });

  readonly stats = computed(() => {
    const list = this.visites();
    return {
      total: list.length,
      planifiees: list.filter(v => v.statut === 'PLANIFIEE').length,
      realisees: list.filter(v => v.statut === 'REALISEE').length,
      ventes: list.filter(v => v.resultat === 'VENTE').length
    };
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const [v, b, c] = await Promise.all([
        this.service.list(),
        this.supabase.from('biens').select('id, title, city').order('title'),
        this.supabase.from('clients').select('id, nom, email, telephone').order('nom')
      ]);
      this.visites.set(v);
      this.biens.set(b.data ?? []);
      this.clients.set(c.data ?? []);
    } catch (e: any) {
      this.error.set(e?.message ?? 'Erreur de chargement');
    } finally {
      this.loading.set(false);
    }
  }

  openCreate(): void {
    this.editing.set(null);
    this.resetForm();
    this.showModal.set(true);
  }

  openEdit(v: VisiteTerrain): void {
    this.editing.set(v);
    const d = new Date(v.date_visite);
    this.form = {
      bien_id: v.bien_id,
      client_id: v.client_id ?? null,
      client_nom: v.client_nom ?? '',
      client_email: v.client_email ?? '',
      client_tel: v.client_tel ?? '',
      date_visite: d.toISOString().slice(0, 10),
      heure_visite: d.toTimeString().slice(0, 5),
      notes: v.notes ?? ''
    };
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.editing.set(null);
    this.resetForm();
  }

  private resetForm(): void {
    this.form = {
      bien_id: null, client_id: null,
      client_nom: '', client_email: '', client_tel: '',
      date_visite: '', heure_visite: '10:00', notes: ''
    };
  }

  onClientChange(): void {
    const c = this.clients().find(x => x.id === this.form.client_id);
    if (c) {
      this.form.client_nom = c.nom ?? '';
      this.form.client_email = c.email ?? '';
      this.form.client_tel = c.telephone ?? '';
    }
  }

  async save(): Promise<void> {
    if (!this.form.bien_id || !this.form.date_visite) {
      alert('Bien et date obligatoires');
      return;
    }

    this.saving.set(true);
    const dateTime = new Date(`${this.form.date_visite}T${this.form.heure_visite}:00`);

    const payload: Partial<VisiteTerrain> = {
      bien_id: this.form.bien_id,
      client_id: this.form.client_id,
      client_nom: this.form.client_nom || null,
      client_email: this.form.client_email || null,
      client_tel: this.form.client_tel || null,
      date_visite: dateTime.toISOString(),
      notes: this.form.notes || null
    };

    try {
      if (this.editing()) {
        await this.service.update(this.editing()!.id!, payload);
      } else {
        await this.service.create({ ...payload, statut: 'PLANIFIEE' });
      }
      this.closeModal();
      await this.load();
    } catch (e: any) {
      alert('Erreur : ' + e.message);
    } finally {
      this.saving.set(false);
    }
  }

  async markRealisee(v: VisiteTerrain): Promise<void> {
    if (!confirm('Marquer cette visite comme réalisée ?')) return;
    await this.service.update(v.id!, { statut: 'REALISEE' });
    await this.load();
  }

  async markAnnulee(v: VisiteTerrain): Promise<void> {
    if (!confirm('Annuler cette visite ?')) return;
    await this.service.update(v.id!, { statut: 'ANNULEE' });
    await this.load();
  }

  async setResultat(v: VisiteTerrain, resultat: VisiteResultat): Promise<void> {
    if (!resultat) return;
    await this.service.update(v.id!, { resultat, statut: 'REALISEE' });
    await this.load();
  }

  async delete(v: VisiteTerrain): Promise<void> {
    if (!confirm('Supprimer définitivement cette visite ?')) return;
    await this.service.delete(v.id!);
    await this.load();
  }

  formatDate(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleDateString('fr-FR', {
      weekday: 'short', day: '2-digit', month: 'short', year: 'numeric'
    }) + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  statutLabel(s: VisiteStatut): string {
    const map: Record<VisiteStatut, string> = {
      PLANIFIEE: 'Planifiée',
      REALISEE: 'Réalisée',
      ANNULEE: 'Annulée',
      REPORTEE: 'Reportée'
    };
    return map[s] ?? s;
  }

  resultatLabel(r: VisiteResultat): string {
    if (!r) return '—';
    const map: Record<NonNullable<VisiteResultat>, string> = {
      INTERESSE: 'Intéressé',
      PAS_INTERESSE: 'Pas intéressé',
      OFFRE: 'A fait une offre',
      VENTE: 'Vente conclue'
    };
    return map[r] ?? r;
  }

  statutClass(s: VisiteStatut): string {
    return 'badge badge--' + s.toLowerCase();
  }

  resultatClass(r: VisiteResultat): string {
    return r ? 'badge badge--result-' + r.toLowerCase() : '';
  }
}