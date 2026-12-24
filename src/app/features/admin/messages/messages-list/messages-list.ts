// src/app/features/admin/messages/messages-list/messages-list.ts
import { Component, OnInit, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SupabaseService } from '../../../../shared/services/supabase.service';
import {
  BienType, BienStatus, LABELS_TYPE, LABELS_STATUS
} from '../../../../shared/models/bien.model';
import { Message } from '../../../../shared/models/message.model';
import { ToastService } from '../../../../shared/services/toasts.service';

type MessageFilter = 'all' | 'unread' | 'read';

@Component({
  selector: 'app-messages-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './messages-list.html',
  styleUrl: './messages-list.scss'
})
export class MessagesListComponent implements OnInit {

  private supabase = inject(SupabaseService).supabase;
  private toast = inject(ToastService);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly messages = signal<Message[]>([]);
  readonly busyId = signal<string | null>(null);
  readonly deletingId = signal<string | null>(null);

  // ✅ Filtre + Recherche
  readonly filter = signal<MessageFilter>('all');
  readonly search = signal('');

  // ✅ Affichage progressif (4 par 4)
  readonly pageSize = signal(4);
  readonly visibleCount = signal(4);

  // ✅ Labels exposés
  readonly LABELS_TYPE = LABELS_TYPE;
  readonly LABELS_STATUS = LABELS_STATUS;

  // ✅ Compteurs
  readonly totalCount = computed(() => this.messages().length);
  readonly unreadCount = computed(() =>
    this.messages().filter(m => m.lu !== true).length
  );
  readonly readCount = computed(() =>
    this.messages().filter(m => m.lu === true).length
  );

  // ✅ Liste filtrée
  readonly filtered = computed<Message[]>(() => {
    const f = this.filter();
    const q = this.search().trim().toLowerCase();

    return this.messages().filter(m => {
      if (f === 'unread' && m.lu === true) return false;
      if (f === 'read' && m.lu !== true) return false;

      if (!q) return true;

      return (
        (m.nom ?? '').toLowerCase().includes(q) ||
        (m.email ?? '').toLowerCase().includes(q) ||
        (m.telephone ?? '').toLowerCase().includes(q) ||
        (m.message ?? '').toLowerCase().includes(q) ||
        (m.bien?.title ?? '').toLowerCase().includes(q) ||
        (m.bien?.city ?? '').toLowerCase().includes(q)
      );
    });
  });

  readonly totalFiltered = computed(() => this.filtered().length);

  readonly paginatedMessages = computed(() =>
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

  constructor() {
    // Si le filtre ou la recherche change → on revient à 4 messages
    effect(() => {
      this.filter();
      this.search();
      this.visibleCount.set(4);
    });
  }

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  // ============================================================
  // CHARGEMENT
  // ============================================================
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const { data, error } = await this.supabase
        .from('messages')
        .select(`
          *,
          bien:biens(
            id, title, city, status,
            priceGnf:price_gnf,
            surfaceM2:surface_m2,
            typeBien:type_bien,
            imageUrl:image_url
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      this.messages.set((data ?? []) as Message[]);
      this.visibleCount.set(4);

    } catch (e: any) {
      console.error('[MessagesList] Erreur :', e);
      this.error.set(e?.message ?? 'Erreur lors du chargement des messages.');
    } finally {
      this.loading.set(false);
    }
  }

  // ============================================================
  // FILTRES
  // ============================================================
  setFilter(f: MessageFilter): void {
    this.filter.set(f);
  }

  onSearch(e: Event): void {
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
      const list = document.querySelector('.messages-list');
      list?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  }

  // ============================================================
  // ACTIONS
  // ============================================================
  async markAsRead(msg: Message): Promise<void> {
    if (!msg.id || msg.lu === true) return;
    this.busyId.set(msg.id);

    try {
      const { error } = await this.supabase
        .from('messages')
        .update({ lu: true })
        .eq('id', msg.id);

      if (error) throw error;

      this.messages.update(list =>
        list.map(m => m.id === msg.id ? { ...m, lu: true } : m)
      );

      this.toast.show('Message lu', `Le message de "${msg.nom}" est marqué comme lu.`, 'success');
    } catch (e: any) {
      this.toast.show('Erreur', e?.message ?? 'Impossible de marquer le message.', 'error');
    } finally {
      this.busyId.set(null);
    }
  }

  async markAsUnread(msg: Message): Promise<void> {
    if (!msg.id || msg.lu !== true) return;
    this.busyId.set(msg.id);

    try {
      const { error } = await this.supabase
        .from('messages')
        .update({ lu: false })
        .eq('id', msg.id);

      if (error) throw error;

      this.messages.update(list =>
        list.map(m => m.id === msg.id ? { ...m, lu: false } : m)
      );

      this.toast.show('Message non lu', `Le message de "${msg.nom}" est marqué comme non lu.`, 'info');
    } catch (e: any) {
      this.toast.show('Erreur', e?.message ?? 'Impossible de modifier le message.', 'error');
    } finally {
      this.busyId.set(null);
    }
  }

  async onDelete(msg: Message): Promise<void> {
    if (!msg.id) return;
    if (!confirm(`Supprimer le message de "${msg.nom}" ?`)) return;

    this.deletingId.set(msg.id);

    try {
      const { error } = await this.supabase
        .from('messages')
        .delete()
        .eq('id', msg.id);

      if (error) throw error;

      this.messages.update(list => list.filter(m => m.id !== msg.id));
      this.toast.show('Message supprimé', `Le message de "${msg.nom}" a été supprimé.`, 'success');
    } catch (e: any) {
      this.toast.show('Erreur', e?.message ?? 'Impossible de supprimer.', 'error');
    } finally {
      this.deletingId.set(null);
    }
  }

  // ============================================================
  // ✅ HELPERS — TOUS LES LABELS ET ACTIONS
  // ============================================================

  statusLabel(status: string | null | undefined): string {
    if (!status) return '';
    return this.LABELS_STATUS[status as BienStatus] ?? status;
  }

  typeLabel(type: string | null | undefined): string {
    if (!type) return '';
    return this.LABELS_TYPE[type as BienType] ?? type;
  }

  cleanPhone(phone: string): string {
    return (phone ?? '').replace(/[^\d]/g, '');
  }

  emailSubject(msg: Message): string {
    const bien = msg.bien?.title ? ` — ${msg.bien.title}` : '';
    return encodeURIComponent(`Re: Votre demande${bien}`);
  }

  emailBody(msg: Message): string {
    const bien = msg.bien?.title ?? 'notre bien';
    return encodeURIComponent(
      `Bonjour ${msg.nom},\n\n` +
      `Merci pour votre message concernant "${bien}".\n\n` +
      `Nous vous recontactons rapidement pour en discuter.\n\n` +
      `Cordialement,\nL'équipe SOGUIAM`
    );
  }

  whatsappText(msg: Message): string {
    const bien = msg.bien?.title ?? 'notre bien';
    return encodeURIComponent(
      `Bonjour ${msg.nom}, ici SOGUIAM. ` +
      `Nous avons bien reçu votre message concernant "${bien}". ` +
      `Comment pouvons-nous vous aider ?`
    );
  }

  timeAgo(dateStr?: string): string {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);

    if (mins < 1) return 'à l\'instant';
    if (mins < 60) return `il y a ${mins} min`;

    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `il y a ${hrs}h`;

    const days = Math.floor(hrs / 24);
    if (days < 7) return `il y a ${days}j`;

    return new Date(dateStr).toLocaleDateString('fr-FR');
  }
}