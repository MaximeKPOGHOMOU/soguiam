// src/app/features/admin/dashboard/dashboard/dashboard.ts
import { Component, signal, inject, OnInit, OnDestroy, computed, NgZone, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SupabaseService } from '../../../../shared/services/supabase.service';
import { TransactionsService } from '../../../../shared/services/transactions.service';
import { Transaction } from '../../../../shared/models/transaction.model';
import {
  Bien, BienType, BienStatus, LABELS_TYPE, LABELS_STATUS
} from '../../../../shared/models/bien.model';

interface StatCard {
  label: string;
  value: number;
  icon: 'terrain' | 'projet' | 'realisation' | 'message' | 'temoignage' | 'client';
  trend: string;
  color: 'accent' | 'blue' | 'green' | 'orange' | 'vert' | 'purple' | 'pink';
}
interface MonthlyPoint {
  label: string;
  value: number;
  clients: number;
  realisations: number;
}

interface StatusSegment {
  label: string;
  value: number;
  percent: number;
  color: string;
  dasharray: string;
  dashoffset: number;
}

interface VisitCountdown {
  percent: number;
  circumference: number;
  offset: number;
  label: string;
  short: string;
  isSoon: boolean;
  isPast: boolean;
}

type MessageFilter = 'all' | 'unread' | 'read';
type MonthlyKey = 'value' | 'clients' | 'realisations';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class DashboardComponent implements OnInit, OnDestroy {

  private supabase = inject(SupabaseService).supabase;
  private transactionsService = inject(TransactionsService);
  private ngZone = inject(NgZone);
  private cdr = inject(ChangeDetectorRef);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly stats = signal<StatCard[]>([]);
  readonly recentMessages = signal<any[]>([]);
  readonly recentVisites = signal<any[]>([]);

  readonly monthlyData = signal<MonthlyPoint[]>([]);
  readonly statusData = signal<{ label: string; value: number }[]>([]);
  readonly maxMonthly = signal(0);

  readonly transactions = this.transactionsService.transactions;

  readonly currentYear = new Date().getFullYear();

  readonly today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  readonly LABELS_TYPE = LABELS_TYPE;
  readonly LABELS_STATUS = LABELS_STATUS;

  private readonly STATUS_CONFIG = [
    { key: 'A_VENDRE',      label: 'À vendre',      color: '#f97316' },
    { key: 'A_LOUER',       label: 'À louer',       color: '#3b82f6' },
    { key: 'COUP_DE_COEUR', label: 'Coups de cœur', color: '#e11d48' },
  ] as const;

  readonly hoveredSegment = signal<StatusSegment | null>(null);

  onSegmentEnter(seg: StatusSegment): void { this.hoveredSegment.set(seg); }
  onSegmentLeave(): void { this.hoveredSegment.set(null); }

  // ============================================================
  // ✅ COMPTE À REBOURS — HORLOGE RÉACTIVE (1 tick / seconde)
  // ============================================================
  readonly now = signal<number>(Date.now());
  private nowTimer: any = null;

  readonly RING_RADIUS = 18;
  readonly RING_CIRCUMFERENCE = 2 * Math.PI * this.RING_RADIUS;

  visitCountdown(v: any): VisitCountdown {
    const start  = v?.created_at  ? new Date(v.created_at).getTime()  : NaN;
    const target = v?.date_visite ? new Date(v.date_visite).getTime() : NaN;
    const now    = this.now();

    // Date manquante / invalide
    if (isNaN(target)) {
      return {
        percent: 0,
        circumference: this.RING_CIRCUMFERENCE,
        offset: this.RING_CIRCUMFERENCE,
        label: 'Date inconnue',
        short: '—',
        isSoon: false,
        isPast: true
      };
    }

    const diff = target - now;

    // Visite passée → ✓
    if (diff <= 0) {
      return {
        percent: 0,
        circumference: this.RING_CIRCUMFERENCE,
        offset: this.RING_CIRCUMFERENCE,
        label: 'Passée',
        short: '✓',
        isSoon: false,
        isPast: true
      };
    }

    // Durée totale (pour le pourcentage éventuel)
    const totalDuration = !isNaN(start) && target > start
      ? target - start
      : 24 * 60 * 60 * 1000;

    const fraction = Math.max(0, Math.min(diff / totalDuration, 1));
    const percent = Math.round(fraction * 100);
    const offset = this.RING_CIRCUMFERENCE * (1 - fraction);

    // ✅ Formatage TOUJOURS avec les secondes → décroît chaque seconde
    const totalSec = Math.floor(diff / 1000);
    const days    = Math.floor(totalSec / 86400);
    const hours   = Math.floor((totalSec % 86400) / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;

    let label: string;
    let short: string;

    if (days > 0) {
      label = `Dans ${days}j ${hours}h ${minutes}m ${seconds}s`;
      short = `${days}j`;
    } else if (hours > 0) {
      label = `Dans ${hours}h ${minutes}m ${seconds}s`;
      short = `${hours}h`;
    } else if (minutes > 0) {
      label = `Dans ${minutes}m ${seconds}s`;
      short = `${minutes}m`;
    } else {
      label = `Dans ${seconds}s`;
      short = `${seconds}s`;
    }

    return {
      percent,
      circumference: this.RING_CIRCUMFERENCE,
      offset,
      label,
      short,
      isSoon: diff < 60 * 60 * 1000, // < 1h
      isPast: false
    };
  }

  // ============================================================
  // FILTRE MESSAGES
  // ============================================================
  readonly messageFilter = signal<MessageFilter>('all');

  readonly totalMessagesCount = signal(0);
  readonly unreadMessagesCount = signal(0);
  readonly readMessagesCount = signal(0);

  readonly filteredMessages = computed(() => {
    const filter = this.messageFilter();
    const list = this.recentMessages();

    if (filter === 'unread') return list.filter((m: any) => m.lu !== true);
    if (filter === 'read')   return list.filter((m: any) => m.lu === true);
    return list;
  });

  setFilter(filter: MessageFilter): void {
    this.messageFilter.set(filter);
  }

  readonly totalTerrains = computed(() =>
    this.stats().find(s => s.label === 'Biens')?.value ?? 0
  );

  readonly statusSegments = computed<StatusSegment[]>(() => {
    const data = this.statusData();
    const total = data.reduce((s, d) => s + d.value, 0);
    if (total === 0) return [];

    const colorFor = (label: string) =>
      this.STATUS_CONFIG.find(c => c.label === label)?.color ?? '#64748b';

    const circumference = 2 * Math.PI * 48;
    const gap = 2;
    let offset = 0;

    return data
      .filter(d => d.value > 0)
      .map(d => {
        const fraction = d.value / total;
        const dash = fraction * circumference;
        const visible = Math.max(dash - gap, 0);

        const seg: StatusSegment = {
          label: d.label,
          value: d.value,
          percent: Math.round(fraction * 100),
          color: colorFor(d.label),
          dasharray: `${visible} ${circumference - visible}`,
          dashoffset: -offset
        };
        offset += dash;
        return seg;
      });
  });

  readonly yTicks = computed<number[]>(() => {
    const max = this.maxMonthly();
    if (max <= 0) return [4, 3, 2, 1, 0];
    const step = Math.max(1, Math.ceil(max / 4));
    const top = step * 4;
    return [top, top - step, top - step * 2, top - step * 3, 0];
  });

  // ============================================================
  // VENTES PAR MOIS
  // ============================================================
  readonly salesByMonth = computed(() => {
    const transactions = this.transactions();
    const year = this.currentYear;

    const months = [
      'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin',
      'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'
    ];

    return months.map((label, index) => {
      const total = transactions
        .filter((t: Transaction) => {
          if (t.type !== 'REVENU' || !t.date_transaction) return false;
          const d = new Date(t.date_transaction);
          return d.getFullYear() === year && d.getMonth() === index;
        })
        .reduce((sum, t) => sum + Number(t.amount_gnf ?? 0), 0);

      return { label, total };
    });
  });

  // ============================================================
  // DÉPENSES PAR MOIS
  // ============================================================
  readonly expensesByMonth = computed(() => {
    const transactions = this.transactions();
    const year = this.currentYear;

    const months = [
      'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin',
      'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'
    ];

    return months.map((label, index) => {
      const total = transactions
        .filter((t: Transaction) => {
          if (t.type !== 'DEPENSE' || !t.date_transaction) return false;
          const d = new Date(t.date_transaction);
          return d.getFullYear() === year && d.getMonth() === index;
        })
        .reduce((sum, t) => sum + Math.abs(Number(t.amount_gnf ?? 0)), 0);

      return { label, total };
    });
  });

  // ============================================================
  // ÉCHELLES Y POUR VENTES + DÉPENSES
  // ============================================================
  readonly salesAndExpensesMax = computed<number>(() => {
    const s = Math.max(...this.salesByMonth().map(m => m.total), 0);
    const e = Math.max(...this.expensesByMonth().map(m => m.total), 0);
    return Math.max(s, e, 0);
  });

  readonly combinedYTicks = computed<number[]>(() => {
    const max = this.salesAndExpensesMax();
    if (max <= 0) return [0, 0, 0, 0, 0];

    const exp = Math.floor(Math.log10(max));
    const base = Math.pow(10, exp);
    const top = [1, 2, 5, 10].map(m => m * base).find(v => v >= max) ?? max;

    return [top, top * 0.75, top * 0.5, top * 0.25, 0]
      .map(v => Math.round(v));
  });

  // ============================================================
  // VISITES PAR MOIS (bar chart)
  // ============================================================
  readonly visitsByMonth = signal<{ label: string; total: number }[]>([]);

  readonly visitsYTicks = computed<number[]>(() => {
    const data = this.visitsByMonth();
    const max = Math.max(...data.map(d => d.total), 0);
    if (max <= 0) return [0, 0, 0, 0, 0];

    const exp = Math.floor(Math.log10(max));
    const base = Math.pow(10, exp);
    const top = [1, 2, 5, 10].map(m => m * base).find(v => v >= max) ?? max;

    return [top, top * 0.75, top * 0.5, top * 0.25, 0]
      .map(v => Math.round(v));
  });

  readonly visitBarHeight = (value: number): number => {
    const max = Math.max(...this.visitsByMonth().map(v => v.total), 1);
    return Math.max((value / max) * 100, value > 0 ? 4 : 0);
  };

  readonly totalVisits = computed(() =>
    this.visitsByMonth().reduce((s, v) => s + v.total, 0)
  );

  // ============================================================
  // HELPERS GÉNÉRIQUES COURBE
  // ============================================================
  private pointCoordsGeneric(
    data: { label: string; total: number }[],
    max: number
  ): { label: string; value: number; x: number; y: number }[] {
    const W = 1200, H = 320;
    const padX = 40, padTop = 24, padBottom = 16;
    const usableW = W - padX * 2;
    const usableH = H - padTop - padBottom;
    const safeMax = max || 1;

    return data.map((d, i) => {
      const x = padX + (i / (data.length - 1 || 1)) * usableW;
      const y = padTop + usableH - (d.total / safeMax) * usableH;
      return { label: d.label, value: d.total, x, y };
    });
  }

  private buildSmoothPath(pts: { x: number; y: number }[]): string {
    if (pts.length === 0) return '';
    let d = `M ${pts[0].x} ${pts[0].y}`;

    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] ?? pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] ?? p2;

      const t = 0.2;
      let cp1x = p1.x + (p2.x - p0.x) * t;
      let cp1y = p1.y + (p2.y - p0.y) * t;
      let cp2x = p2.x - (p3.x - p1.x) * t;
      let cp2y = p2.y - (p3.y - p1.y) * t;

      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);
      cp1y = Math.max(minY, Math.min(maxY, cp1y));
      cp2y = Math.max(minY, Math.min(maxY, cp2y));

      d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
    }
    return d;
  }

  pointCoordsSalesCombined() {
    return this.pointCoordsGeneric(this.salesByMonth(), this.salesAndExpensesMax());
  }
  linePathSalesCombined(): string {
    return this.buildSmoothPath(this.pointCoordsSalesCombined());
  }
  areaPathSalesCombined(): string {
    const pts = this.pointCoordsSalesCombined();
    if (pts.length === 0) return '';
    const line = this.linePathSalesCombined();
    const last = pts[pts.length - 1];
    const first = pts[0];
    return `${line} L ${last.x} 320 L ${first.x} 320 Z`;
  }

  pointCoordsExpensesCombined() {
    return this.pointCoordsGeneric(this.expensesByMonth(), this.salesAndExpensesMax());
  }
  linePathExpensesCombined(): string {
    return this.buildSmoothPath(this.pointCoordsExpensesCombined());
  }
  areaPathExpensesCombined(): string {
    const pts = this.pointCoordsExpensesCombined();
    if (pts.length === 0) return '';
    const line = this.linePathExpensesCombined();
    const last = pts[pts.length - 1];
    const first = pts[0];
    return `${line} L ${last.x} 320 L ${first.x} 320 Z`;
  }

  // ============================================================
  // INIT / DESTROY
  // ============================================================
  async ngOnInit(): Promise<void> {
    await this.loadData();

    // ✅ Tick chaque seconde DANS la zone Angular → le DOM se met à jour visiblement
    this.ngZone.runOutsideAngular(() => {
      this.nowTimer = setInterval(() => {
        this.ngZone.run(() => {
          this.now.set(Date.now());
          this.cdr.markForCheck();
        });
      }, 1000);
    });
  }

  ngOnDestroy(): void {
    if (this.nowTimer) {
      clearInterval(this.nowTimer);
      this.nowTimer = null;
    }
  }

  private async loadData(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const [
        terrains, realisations, messages, temoignages, clients,
        recentMsgs, recentVisites, allTerrains, allClients, allRealisations,
        unreadMsgQuery, readMsgQuery
      ] = await Promise.all([

        this.supabase.from('biens').select('id', { count: 'exact', head: true }),
        this.supabase.from('realisations').select('id', { count: 'exact', head: true }),
        this.supabase.from('messages').select('id', { count: 'exact', head: true }),
        this.supabase.from('temoignages').select('id', { count: 'exact', head: true }),
        this.supabase.from('clients').select('id', { count: 'exact', head: true }),

        this.supabase.from('messages').select(`
          *,
          bien:biens(
            id, title, city, status,
            priceGnf:price_gnf,
            surfaceM2:surface_m2,
            typeBien:type_bien,
            imageUrl:image_url
          )
        `).order('created_at', { ascending: false }).limit(5),

        this.supabase.from('bien_visites_terrain').select(`
          *,
          bien:biens(
            id, title, city, status,
            priceGnf:price_gnf,
            surfaceM2:surface_m2,
            typeBien:type_bien,
            imageUrl:image_url
          )
        `).order('date_visite', { ascending: true }).limit(5),

        this.supabase.from('biens').select('status, created_at'),
        this.supabase.from('clients').select('created_at'),
        this.supabase.from('realisations').select('created_at'),

        this.supabase.from('messages')
          .select('id', { count: 'exact', head: true })
          .eq('lu', false),

        this.supabase.from('messages')
          .select('id', { count: 'exact', head: true })
          .eq('lu', true)
      ]);

      const results = [
        terrains, realisations, messages, temoignages, clients,
        recentMsgs, recentVisites, allTerrains, allClients, allRealisations,
        unreadMsgQuery, readMsgQuery
      ];
      const failed = results.find(r => r.error);
      if (failed?.error) throw failed.error;

      this.stats.set([
        { label: 'Biens',        value: terrains.count ?? 0,     icon: 'terrain',     trend: 'Total des biens',  color: 'blue'   },
        { label: 'Clients',      value: clients.count ?? 0,      icon: 'client',      trend: 'Inscrits',         color: 'green'  },
        { label: 'Messages',     value: messages.count ?? 0,     icon: 'message',     trend: 'À traiter',        color: 'orange' },
        { label: 'Réalisations', value: realisations.count ?? 0, icon: 'realisation', trend: 'Projets réalisés', color: 'purple' },
        { label: 'Témoignages',  value: temoignages.count ?? 0,  icon: 'temoignage',  trend: 'Publiés',          color: 'pink'   }
      ]);

      this.totalMessagesCount.set(messages.count ?? 0);
      this.unreadMessagesCount.set(unreadMsgQuery.count ?? 0);
      this.readMessagesCount.set(readMsgQuery.count ?? 0);

      this.recentMessages.set(recentMsgs.data ?? []);
      this.recentVisites.set(recentVisites.data ?? []);

      this.computeMonthlyChart(
        allTerrains.data ?? [],
        allClients.data ?? [],
        allRealisations.data ?? []
      );
      this.computeStatusChart(allTerrains.data ?? []);

      // Visites par mois
      let visitsData: any[] = [];
      try {
        const { data, error } = await this.supabase
          .from('bien_visites_terrain')
          .select('id, date_visite, created_at');

        if (error) {
          console.warn('[Visites] Erreur Supabase:', error.message);
        } else {
          visitsData = data ?? [];
        }
      } catch (e) {
        console.error('[Visites] Exception:', e);
      }
      this.computeVisitsChart(visitsData);

      await this.transactionsService.list();

    } catch (e: any) {
      console.error('[Dashboard] Erreur :', e);
      this.error.set(e?.message ?? 'Erreur lors du chargement des données.');
    } finally {
      this.loading.set(false);
    }
  }

  private computeMonthlyChart(
    terrains: any[],
    clients: any[],
    realisations: any[]
  ): void {
    const months = [
      'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin',
      'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'
    ];
    const year = this.currentYear;
    const tCounts = new Array(12).fill(0);
    const cCounts = new Array(12).fill(0);
    const rCounts = new Array(12).fill(0);

    terrains.forEach(t => {
      if (!t.created_at) return;
      const d = new Date(t.created_at);
      if (d.getFullYear() === year) tCounts[d.getMonth()]++;
    });

    clients.forEach(c => {
      if (!c.created_at) return;
      const d = new Date(c.created_at);
      if (d.getFullYear() === year) cCounts[d.getMonth()]++;
    });

    realisations.forEach(r => {
      if (!r.created_at) return;
      const d = new Date(r.created_at);
      if (d.getFullYear() === year) rCounts[d.getMonth()]++;
    });

    const max = Math.max(...tCounts, ...cCounts, ...rCounts, 1);
    this.maxMonthly.set(max);

    this.monthlyData.set(
      months.map((label, i) => ({
        label,
        value: tCounts[i],
        clients: cCounts[i],
        realisations: rCounts[i]
      }))
    );
  }

  private computeStatusChart(terrains: any[]): void {
    this.statusData.set(
      this.STATUS_CONFIG.map(cfg => ({
        label: cfg.label,
        value: terrains.filter(t => t.status === cfg.key).length
      }))
    );
  }

  private computeVisitsChart(visits: any[]): void {
    const months = [
      'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin',
      'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'
    ];
    const year = this.currentYear;
    const counts = new Array(12).fill(0);

    visits.forEach(v => {
      const raw = v.date_visite || v.created_at;
      if (!raw) return;
      const d = new Date(raw);
      if (isNaN(d.getTime())) return;
      if (d.getFullYear() === year) counts[d.getMonth()]++;
    });

    this.visitsByMonth.set(
      months.map((label, i) => ({ label, total: counts[i] }))
    );
  }

  // ============================================================
  // HELPERS LINE CHART (Activité mensuelle) — 3 clés
  // ============================================================
  pointCoords(
    data: MonthlyPoint[],
    key: MonthlyKey
  ): { label: string; value: number; x: number; y: number }[] {
    const W = 1200, H = 320;
    const padX = 40, padTop = 24, padBottom = 16;
    const max = this.maxMonthly() || 1;
    const usableW = W - padX * 2;
    const usableH = H - padTop - padBottom;

    return data.map((d, i) => {
      const x = padX + (i / (data.length - 1 || 1)) * usableW;
      const v = (d[key] as number) ?? 0;
      const y = padTop + usableH - (v / max) * usableH;
      return { label: d.label, value: v, x, y };
    });
  }

  linePath(data: MonthlyPoint[], key: MonthlyKey): string {
    return this.buildSmoothPath(this.pointCoords(data, key));
  }

  areaPath(data: MonthlyPoint[], key: MonthlyKey): string {
    const pts = this.pointCoords(data, key);
    if (pts.length === 0) return '';
    const line = this.linePath(data, key);
    const last = pts[pts.length - 1];
    const first = pts[0];
    return `${line} L ${last.x} 320 L ${first.x} 320 Z`;
  }

  // ============================================================
  // HELPERS LABELS
  // ============================================================
  statusLabel(status: string | null | undefined): string {
    if (!status) return '';
    return this.LABELS_STATUS[status as BienStatus] ?? status;
  }

  typeLabel(type: string | null | undefined): string {
    if (!type) return '';
    return this.LABELS_TYPE[type as BienType] ?? type;
  }

  // ============================================================
  // HELPERS RECONTACT
  // ============================================================
  cleanPhone(phone: string): string {
    return (phone ?? '').replace(/[^\d]/g, '');
  }

  emailSubject(msg: any): string {
    const bien = msg.bien?.title ? ` — ${msg.bien.title}` : '';
    return encodeURIComponent(`Re: Votre demande${bien}`);
  }

  emailBody(msg: any): string {
    const bien = msg.bien?.title ?? 'notre bien';
    const nom = msg.nom ?? 'cher client';
    return encodeURIComponent(
      `Bonjour ${nom},\n\n` +
      `Merci pour votre message concernant "${bien}".\n\n` +
      `Nous vous recontactons rapidement pour en discuter.\n\n` +
      `Cordialement,\nL'équipe SOGUIAM`
    );
  }

  whatsappText(msg: any): string {
    const bien = msg.bien?.title ?? 'notre bien';
    const nom = msg.nom ?? 'cher client';
    return encodeURIComponent(
      `Bonjour ${nom}, ici SOGUIAM. ` +
      `Nous avons bien reçu votre message concernant "${bien}". ` +
      `Comment pouvons-vous aider ?`
    );
  }

  async markAsRead(msg: any): Promise<void> {
    if (!msg.id || msg.lu === true) return;

    try {
      await this.supabase
        .from('messages')
        .update({ lu: true })
        .eq('id', msg.id);

      this.recentMessages.update(list =>
        list.map(m => m.id === msg.id ? { ...m, lu: true } : m)
      );

      this.unreadMessagesCount.update(n => Math.max(0, n - 1));
      this.readMessagesCount.update(n => n + 1);
    } catch (e) {
      console.error('Erreur markAsRead:', e);
    }
  }
}