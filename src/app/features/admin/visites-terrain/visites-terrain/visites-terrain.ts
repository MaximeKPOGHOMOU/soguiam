// src/app/features/admin/visites-terrain/visites-terrain/visites-terrain.ts
import {
  Component, inject, OnInit, OnDestroy, signal, computed, effect,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  BienVisitesService,
  VisiteTerrain,
  VisiteStatut,
  VisiteResultat
} from '../../../../shared/services/bien-visites.service';
import { SupabaseService } from '../../../../shared/services/supabase.service';
import { ToastService } from '../../../../shared/services/toasts.service';

interface VisitRing {
  circumference: number;
  offset: number;
  percent: number;
  short: string;
  label: string;
  color: 'blue' | 'orange' | 'green' | 'gray' | 'red';
  isSoon: boolean;
  isPast: boolean;
}

@Component({
  selector: 'app-visites-terrain',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './visites-terrain.html',
  styleUrl: './visites-terrain.css'
})
export class VisitesTerrainComponent implements OnInit, OnDestroy {

  private service = inject(BienVisitesService);
  private supabase = inject(SupabaseService).supabase;
  private toast = inject(ToastService);
  private cdr = inject(ChangeDetectorRef);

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
  readonly emailingId = signal<number | null>(null);

  // ============================================================
  // ✅ COMPTE À REBOURS — HORLOGE RÉACTIVE (1 tick / seconde)
  // ============================================================
  readonly now = signal<number>(Date.now());
  private nowTimer: any = null;

  readonly RING_RADIUS = 18;
  readonly RING_CIRCUMFERENCE = 2 * Math.PI * this.RING_RADIUS;

  // ============================================================
  // AFFICHAGE PROGRESSIF (4 par 4)
  // ============================================================
  readonly pageSize = signal(4);
  readonly visibleCount = signal(4);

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

  // ============================================================
  // ✅ COMPUTED : rings (Map id → VisitRing)
  //    Dépend explicitement de `now` ET `visites` → ré-évalue chaque seconde
  // ============================================================
  readonly rings = computed<Map<number, VisitRing>>(() => {
    // ⬇️ Lire `now` ici force Angular à recalculer quand `now` change
    const _now = this.now();
    const list = this.visites();
    const map = new Map<number, VisitRing>();

    for (const v of list) {
      if (v.id != null) {
        map.set(v.id, this.visitRing(v, _now));
      }
    }
    return map;
  });

  ringFor(v: VisiteTerrain): VisitRing {
    return this.rings().get(v.id!) ?? this.visitRing(v, this.now());
  }

  // ============================================================
  // COMPUTED
  // ============================================================

  readonly filtered = computed(() => {
    const f = this.filterStatut();
    const q = this.search().trim().toLowerCase();
    let list = this.visites();

    if (f !== 'ALL') list = list.filter(v => v.statut === f);

    if (q) {
      list = list.filter(v => {
        const title = (v.bien?.title ?? '').toLowerCase();
        const city = (v.bien?.city ?? '').toLowerCase();
        const nom = (v.client?.nom ?? v.client_nom ?? '').toLowerCase();
        const email = (v.client_email ?? '').toLowerCase();
        const tel = (v.client_tel ?? '').toLowerCase();
        return title.includes(q) || city.includes(q) || nom.includes(q)
          || email.includes(q) || tel.includes(q);
      });
    }

    return list;
  });

  readonly totalFiltered = computed(() => this.filtered().length);

  readonly paginatedVisites = computed(() =>
    this.filtered().slice(0, this.visibleCount())
  );

  readonly pagination = computed(() => {
    const total = this.totalFiltered();
    const visible = Math.min(this.visibleCount(), total);

    return {
      total,
      visible,
      hasMore: visible < total,
      remaining: Math.max(0, total - visible)
    };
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

  constructor() {
    effect(() => {
      this.filterStatut();
      this.search();
      this.visibleCount.set(4);
    });
  }

  // ============================================================
  // LIFECYCLE
  // ============================================================

  async ngOnInit(): Promise<void> {
    await this.load();

    // ✅ setInterval + detectChanges → le DOM se met à jour chaque seconde
    this.nowTimer = setInterval(() => {
      this.now.set(Date.now());
      this.cdr.detectChanges();
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.nowTimer) {
      clearInterval(this.nowTimer);
      this.nowTimer = null;
    }
  }

  // ============================================================
  // ✅ COMPTE À REBOURS PAR VISITE
  //    `now` est passé en paramètre → dépendance explicite
  // ============================================================

  visitRing(v: VisiteTerrain, now: number): VisitRing {
    const C = this.RING_CIRCUMFERENCE;

    // ✅ Réalisée → vert + ✓
    if (v.statut === 'REALISEE') {
      return {
        circumference: C, offset: 0, percent: 100,
        short: '✓', label: 'Réalisée',
        color: 'green', isSoon: false, isPast: false
      };
    }

    // ❌ Annulée → rouge + ×
    if (v.statut === 'ANNULEE') {
      return {
        circumference: C, offset: 0, percent: 100,
        short: '×', label: 'Annulée',
        color: 'red', isSoon: false, isPast: true
      };
    }

    // ↻ Reportée → gris
    if (v.statut === 'REPORTEE') {
      return {
        circumference: C, offset: 0, percent: 100,
        short: '↻', label: 'Reportée',
        color: 'gray', isSoon: false, isPast: false
      };
    }

    // ✅ PLANIFIEE → anneau qui décroît
    const start  = this.parseDate(v.created_at);
    const target = this.parseDate(v.date_visite);

    if (isNaN(target)) {
      return {
        circumference: C, offset: C, percent: 0,
        short: '—', label: 'Date inconnue',
        color: 'gray', isSoon: false, isPast: true
      };
    }

    const diff = target - now;

    if (diff <= 0) {
      return {
        circumference: C, offset: C, percent: 0,
        short: '✓', label: 'Passée',
        color: 'gray', isSoon: false, isPast: true
      };
    }

    const totalDuration = !isNaN(start) && target > start
      ? target - start
      : 24 * 60 * 60 * 1000;

    const fraction = Math.max(0, Math.min(diff / totalDuration, 1));
    const percent = Math.round(fraction * 100);
    const offset = C * (1 - fraction);

    const totalSec = Math.floor(diff / 1000);
    const days    = Math.floor(totalSec / 86400);
    const hours   = Math.floor((totalSec % 86400) / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;

    // ✅ TOUT affiché : jours, heures, minutes, secondes
    const parts: string[] = [];
    if (days > 0) parts.push(`${days}j`);
    if (hours > 0 || days > 0) parts.push(`${hours}h`);
    if (minutes > 0 || hours > 0 || days > 0) parts.push(`${minutes}m`);
    parts.push(`${seconds}s`);

    const full = parts.join(' ');
    const label = `Dans ${full}`;

    // ✅ Version multi-ligne pour le cercle (2 lignes)
    let short: string;
    if (days > 0) {
      short = `${days}j ${hours}h\n${minutes}m ${seconds}s`;
    } else if (hours > 0) {
      short = `${hours}h ${minutes}m\n${seconds}s`;
    } else {
      short = `${minutes}m ${seconds}s`;
    }

    const isSoon = diff < 60 * 60 * 1000;

    return {
      circumference: C, offset, percent,
      short, label,
      color: isSoon ? 'orange' : 'blue',
      isSoon, isPast: false
    };
  }

  private parseDate(raw: any): number {
    if (!raw) return NaN;
    if (typeof raw === 'number') return raw;
    const s = String(raw).trim();
    const iso = s.includes('T') ? s : s.replace(' ', 'T');
    const t = Date.parse(iso);
    if (!isNaN(t)) return t;
    return new Date(s).getTime();
  }

  // ============================================================
  // LOAD
  // ============================================================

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

  // ============================================================
  // FILTRES & RECHERCHE
  // ============================================================

  setStatut(s: VisiteStatut | 'ALL'): void {
    this.filterStatut.set(s);
  }

  onSearchInput(e: Event): void {
    this.search.set((e.target as HTMLInputElement).value);
  }

  // ============================================================
  // AFFICHAGE PROGRESSIF — handlers
  // ============================================================

  showMore(): void {
    this.visibleCount.update(n => n + this.pageSize());
  }

  showAll(): void {
    this.visibleCount.set(this.totalFiltered());
  }

  collapse(): void {
    this.visibleCount.set(this.pageSize());
    this.scrollToList();
  }

  private scrollToList(): void {
    setTimeout(() => {
      const list = document.querySelector('.vt__list');
      list?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  }

  // ============================================================
  // MODAL
  // ============================================================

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

  // ============================================================
  // SAVE + notification email
  // ============================================================

  async save(): Promise<void> {
    if (!this.form.bien_id || !this.form.date_visite) {
      this.toast.show('Champs requis', 'Bien et date obligatoires.', 'error');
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

    const wasEditing = !!this.editing();
    const editingId = this.editing()?.id;
    const emailToNotify = this.form.client_email?.trim();

    try {
      let visiteId: number | undefined;

      if (wasEditing && editingId) {
        await this.service.update(editingId, payload);
        visiteId = editingId;
      } else {
        const created = await this.service.create({ ...payload, statut: 'PLANIFIEE' });
        visiteId = created?.id;
      }

      this.closeModal();
      await this.load();

      if (wasEditing) {
        this.toast.show('Visite modifiée', 'Les informations ont été mises à jour.', 'success');
      } else if (visiteId && emailToNotify) {
        this.toast.show(
          'Visite créée',
          `Email de confirmation en cours d’envoi à ${emailToNotify}.`,
          'info'
        );
        this.watchConfirmation(visiteId, emailToNotify);
      } else {
        this.toast.show(
          'Visite créée',
          'Aucun email renseigné — pas de confirmation envoyée.',
          'info'
        );
      }
    } catch (e: any) {
      this.toast.show('Erreur', e?.message ?? 'Enregistrement impossible.', 'error');
    } finally {
      this.saving.set(false);
    }
  }

  private watchConfirmation(visiteId: number, email: string): void {
    let attempts = 0;
    const maxAttempts = 6;

    const tick = async () => {
      attempts++;
      const { data } = await this.supabase
        .from('bien_visites_terrain')
        .select('confirmation_sent_at')
        .eq('id', visiteId)
        .single();

      if (data?.confirmation_sent_at) {
        this.toast.show(
          'Confirmation envoyée ✅',
          `Un email vient d’être envoyé à ${email}.`,
          'success'
        );
        await this.load();
        return;
      }

      if (attempts < maxAttempts) {
        setTimeout(tick, 800);
      } else {
        this.toast.show(
          'Email non confirmé',
          'L’envoi peut prendre plus de temps. Vérifiez la boîte du client ou renvoyez manuellement.',
          'error'
        );
        await this.load();
      }
    };

    setTimeout(tick, 800);
  }

  // ============================================================
  // ACTIONS STATUT
  // ============================================================

  async markRealisee(v: VisiteTerrain): Promise<void> {
    if (!confirm('Marquer cette visite comme réalisée ?')) return;
    try {
      await this.service.update(v.id!, { statut: 'REALISEE' });
      await this.load();
      this.toast.show('Visite réalisée', '', 'success');
    } catch (e: any) {
      this.toast.show('Erreur', e?.message ?? 'Action impossible.', 'error');
    }
  }

  async markAnnulee(v: VisiteTerrain): Promise<void> {
    if (!confirm('Annuler cette visite ?')) return;
    try {
      await this.service.update(v.id!, { statut: 'ANNULEE' });
      await this.load();
      this.toast.show('Visite annulée', '', 'success');
    } catch (e: any) {
      this.toast.show('Erreur', e?.message ?? 'Action impossible.', 'error');
    }
  }

  async setResultat(v: VisiteTerrain, resultat: VisiteResultat): Promise<void> {
    if (!resultat) return;
    try {
      await this.service.update(v.id!, { resultat, statut: 'REALISEE' });
      await this.load();
      this.toast.show('Résultat enregistré', '', 'success');
    } catch (e: any) {
      this.toast.show('Erreur', e?.message ?? 'Action impossible.', 'error');
    }
  }

  async delete(v: VisiteTerrain): Promise<void> {
    if (!confirm('Supprimer définitivement cette visite ?')) return;
    try {
      await this.service.delete(v.id!);
      await this.load();
      this.toast.show('Visite supprimée', '', 'success');
    } catch (e: any) {
      this.toast.show('Erreur', e?.message ?? 'Suppression impossible.', 'error');
    }
  }

  // ============================================================
  // RENVOI MANUEL D'EMAILS
  // ============================================================

  async resendConfirmation(v: VisiteTerrain): Promise<void> {
    if (!v.client_email) {
      this.toast.show('Impossible', 'Ce client n’a pas d’email.', 'error');
      return;
    }
    if (!confirm(`Renvoyer la confirmation à ${v.client_email} ?`)) return;

    this.emailingId.set(v.id!);
    try {
      await this.service.update(v.id!, { confirmation_sent_at: null });
      const res = await this.service.sendConfirmation(v.id!);

      if (res?.sent) {
        await this.load();
        this.toast.show('Confirmation renvoyée ✅', res.to ?? '', 'success');
      } else if (res?.skipped) {
        await this.load();
        this.toast.show('Ignoré', res.reason ?? '', 'info');
      } else {
        this.toast.show('Erreur', res?.error ?? 'Envoi impossible.', 'error');
      }
    } catch (e: any) {
      this.toast.show('Erreur', e?.message ?? 'Envoi impossible.', 'error');
    } finally {
      this.emailingId.set(null);
    }
  }

  async resendReminder(v: VisiteTerrain): Promise<void> {
    if (!v.client_email) {
      this.toast.show('Impossible', 'Ce client n’a pas d’email.', 'error');
      return;
    }
    if (!confirm(`Renvoyer le rappel à ${v.client_email} ?`)) return;

    this.emailingId.set(v.id!);
    try {
      await this.service.update(v.id!, { reminder_sent_at: null });
      const res = await this.service.sendReminder(v.id!);

      if (res?.sent) {
        await this.load();
        this.toast.show('Rappel renvoyé ✅', res.to ?? '', 'success');
      } else if (res?.skipped) {
        await this.load();
        this.toast.show('Ignoré', res.reason ?? '', 'info');
      } else {
        this.toast.show('Erreur', res?.error ?? 'Envoi impossible.', 'error');
      }
    } catch (e: any) {
      this.toast.show('Erreur', e?.message ?? 'Envoi impossible.', 'error');
    } finally {
      this.emailingId.set(null);
    }
  }

  // ============================================================
  // HELPERS UI
  // ============================================================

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