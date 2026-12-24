// supabase/functions/_shared/email-templates.ts
export interface VisiteEmailData {
  visite: {
    id: number;
    bien_id: number;
    client_nom?: string | null;
    client_email: string;
    date_visite: string;
    notes?: string | null;
  };
  bien: {
    id: number;
    title?: string | null;
    city?: string | null;
    typeBien?: string | null;
    priceGnf?: number | null;
  } | null;
  appUrl: string;
  contactPhone: string;
}

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return {
    date: d.toLocaleDateString('fr-FR', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
    }),
    heure: d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
  };
};

const typeLabel = (t?: string | null): string =>
  ({
    TERRAIN: 'Terrain',
    APPARTEMENT: 'Appartement',
    MAISON: 'Maison',
    VILLA: 'Villa',
    BUREAU: 'Bureau',
    MAGASIN: 'Commercial',
  } as Record<string, string>)[t ?? ''] ?? (t ?? '');

const priceLabel = (p?: number | null): string =>
  p ? `${Number(p).toLocaleString('fr-FR')} GNF` : '';

function visitBlock(d: VisiteEmailData): string {
  const { date, heure } = fmtDate(d.visite.date_visite);
  return `
    <div style="background:#eff6ff;border-radius:10px;padding:16px;margin:16px 0;">
      <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#0066B3;text-transform:uppercase;letter-spacing:.06em;">
        Rendez-vous
      </p>
      <p style="margin:4px 0;font-size:14px;color:#0f172a;">📅 <strong>${date}</strong></p>
      <p style="margin:4px 0;font-size:14px;color:#0f172a;">🕐 à <strong>${heure}</strong></p>
    </div>`;
}

function bienBlock(d: VisiteEmailData): string {
  const b = d.bien;
  const title = b?.title ?? `Bien #${d.visite.bien_id}`;
  const city = b?.city ?? '';
  const type = typeLabel(b?.typeBien);
  const price = priceLabel(b?.priceGnf);

  return `
    <div style="border:1px solid #e2e8f0;border-radius:10px;padding:16px;margin:16px 0;">
      <h3 style="margin:0 0 8px;color:#0f172a;font-size:16px;">${title}</h3>
      ${city ? `<p style="margin:4px 0;font-size:13px;color:#475569;">📍 ${city}</p>` : ''}
      ${type ? `<p style="margin:4px 0;font-size:13px;color:#475569;">🏠 ${type}</p>` : ''}
      ${price ? `<p style="margin:4px 0;font-size:13px;color:#0066B3;font-weight:700;">💰 ${price}</p>` : ''}
      ${d.visite.notes ? `<p style="margin:8px 0 0;font-size:12px;color:#64748b;font-style:italic;">📝 ${d.visite.notes}</p>` : ''}
    </div>`;
}

function footer(d: VisiteEmailData): string {
  return `
    <p style="font-size:13px;color:#64748b;margin-top:24px;line-height:1.5;">
      Un conseiller SOGUIAM vous contactera pour confirmer le lieu de rendez-vous.
      En cas d'empêchement, prévenez-nous au
      <a href="tel:${d.contactPhone.replace(/\s+/g, '')}" style="color:#0066B3;text-decoration:none;font-weight:600;">
        ${d.contactPhone}
      </a>.
    </p>
    <p style="font-size:11px;color:#94a3b8;margin-top:24px;border-top:1px solid #e2e8f0;padding-top:12px;line-height:1.6;">
      SOGUIAM SARL — Bâtissons l'Avenir Ensemble<br/>
      Conakry, Guinée · contact@soguiam.com
    </p>`;
}

function wrapper(title: string, subtitle: string, body: string): string {
  return `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;background:#ffffff;">
      <div style="background:#0066B3;padding:20px 24px;border-radius:12px 12px 0 0;">
        <h1 style="margin:0;color:#fff;font-size:18px;font-weight:800;">SOGUIAM</h1>
      </div>
      <div style="padding:24px;">
        <h2 style="color:#0066B3;font-size:20px;margin:0 0 4px;font-weight:800;">${title}</h2>
        <p style="color:#64748b;font-size:13px;margin:0 0 20px;">${subtitle}</p>
        ${body}
      </div>
    </div>`;
}

function cta(url: string, label = 'Voir le bien'): string {
  return `
    <p style="margin:20px 0;">
      <a href="${url}"
         style="display:inline-block;background:#0066B3;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:700;font-size:14px;">
        ${label} →
      </a>
    </p>`;
}

export function buildConfirmation(d: VisiteEmailData): { subject: string; html: string } {
  const { date, heure } = fmtDate(d.visite.date_visite);
  const title = d.bien?.title ?? `Bien #${d.visite.bien_id}`;
  const url = `${d.appUrl}/biens/${d.visite.bien_id}`;

  const body = `
    <p style="font-size:14px;line-height:1.6;">Bonjour${d.visite.client_nom ? ' ' + d.visite.client_nom : ''},</p>
    <p style="font-size:14px;line-height:1.6;">
      Nous avons bien enregistré votre demande de visite. Voici les détails.
    </p>
    ${visitBlock(d)}
    ${bienBlock(d)}
    ${cta(url, 'Revoir le bien')}
    ${footer(d)}`;

  return {
    subject: `📅 Visite confirmée : ${title} — ${date} à ${heure}`,
    html: wrapper('Votre visite est confirmée ✅', 'Merci de votre confiance.', body),
  };
}

export function buildReminder(d: VisiteEmailData): { subject: string; html: string } {
  const { date, heure } = fmtDate(d.visite.date_visite);
  const title = d.bien?.title ?? `Bien #${d.visite.bien_id}`;
  const url = `${d.appUrl}/biens/${d.visite.bien_id}`;

  const body = `
    <p style="font-size:14px;line-height:1.6;">Bonjour${d.visite.client_nom ? ' ' + d.visite.client_nom : ''},</p>
    <p style="font-size:14px;line-height:1.6;">
      Petit rappel : vous avez une visite prévue <strong>${date} à ${heure}</strong>.
    </p>
    ${visitBlock(d)}
    ${bienBlock(d)}
    ${cta(url, 'Revoir le bien')}
    ${footer(d)}`;

  return {
    subject: `⏰ Rappel : votre visite demain — ${title}`,
    html: wrapper('Votre visite approche ⏰', 'À demain !', body),
  };
}