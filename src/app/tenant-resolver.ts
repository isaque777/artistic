import { SITE_LANGUAGES, SiteConfig, SiteLanguage, SiteNavItem } from '@isaque777/metallandmodel/site';

/** Public tenant fields used to build the site (GET /public/tenant/findByUrl). */
export interface PublicTenant {
  id?: number;
  title?: string | null;
  code3Digits?: string | null;
  url?: string | null;
  email?: string | null;
  bandIds?: number[] | null;
  type?: { code?: string | null } | null;
}

export interface ArtisticEnvironment {
  apiBaseUrl: string;
  /** Site URL used instead of the browser address (local development), e.g. `https://cavenoire.fi8.xyz`. */
  siteUrl?: string | null;
}

/** Thrown when no tenant has this site address in Dashboard > Tenant > URL. */
export class UnknownSiteError extends Error {
  constructor(readonly siteUrl: string) {
    super(`No tenant is configured for ${siteUrl}`);
  }
}

const SITE_OVERRIDE_KEY = 'artistic-site-url';

/**
 * Address used to look the tenant up. `?site=https://example.fi8.xyz` previews another tenant
 * (remembered for the browser tab), then the environment override, then the page origin.
 */
export function currentSiteUrl(env: ArtisticEnvironment, location: Location = window.location): string {
  const fromQuery = new URLSearchParams(location.search).get('site');
  try {
    if (fromQuery) {
      sessionStorage.setItem(SITE_OVERRIDE_KEY, fromQuery);
    }
    const remembered = sessionStorage.getItem(SITE_OVERRIDE_KEY);
    if (remembered) {
      return remembered;
    }
  } catch {
    if (fromQuery) {
      return fromQuery;
    }
  }
  return env.siteUrl || location.origin;
}

async function getJson<T>(url: string): Promise<T | null> {
  const response = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-cache' });
  if (response.status === 404 || response.status === 204) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText} for ${url}`);
  }
  const text = await response.text();
  return text ? (JSON.parse(text) as T) : null;
}

async function bandIdsOf(api: string, tenant: PublicTenant): Promise<number[]> {
  if (Array.isArray(tenant.bandIds)) {
    return tenant.bandIds.filter((id) => Number.isFinite(id));
  }
  try {
    const ids = await getJson<number[]>(`${api}/public/tenant/${encodeURIComponent(tenant.code3Digits || '')}/bandIds`);
    return Array.isArray(ids) ? ids.filter((id) => Number.isFinite(id)) : [];
  } catch {
    return [];
  }
}

/** Menu used until the tenant configures one in Dashboard > Tenant > Preferences > Menu. */
function defaultNavigation(hasReleases: boolean): SiteNavItem[] {
  const items: SiteNavItem[] = [
    { label: 'nav.news', url: '/news' },
    { label: 'nav.bio', url: '/bio' },
  ];
  if (hasReleases) {
    items.push({ label: 'nav.discography', url: '/disco' });
  }
  items.push({ label: 'nav.links', url: '/link' }, { label: 'nav.contact', url: '/contact' });
  return items;
}

function preferredLanguage(): SiteLanguage {
  const wanted = (navigator.languages || [navigator.language]).map((tag) => (tag || '').slice(0, 2).toLowerCase());
  return (wanted.find((lang) => (SITE_LANGUAGES as readonly string[]).includes(lang)) as SiteLanguage) || 'en';
}

/** Finds the tenant whose URL is this site and turns it into the public-site configuration. */
export async function resolveSiteConfig(env: ArtisticEnvironment): Promise<SiteConfig> {
  const api = env.apiBaseUrl.replace(/\/+$/, '');
  const siteUrl = currentSiteUrl(env);
  const tenant = await getJson<PublicTenant>(`${api}/public/tenant/findByUrl?url=${encodeURIComponent(siteUrl)}`);
  if (!tenant?.code3Digits) {
    throw new UnknownSiteError(siteUrl);
  }
  const bandIds = await bandIdsOf(api, tenant);
  const origin = siteUrl.replace(/\/+$/, '');
  const isLabel = /label|record/i.test(tenant.type?.code || '');
  return {
    apiBaseUrl: api,
    tenantCode: tenant.code3Digits,
    siteName: tenant.title || new URL(siteUrl).hostname,
    kind: isLabel ? 'label' : 'artist',
    bandIds,
    email: tenant.email || undefined,
    faviconUrl: 'favicon.svg',
    articleShareUrl: `${origin}/news/{id}`,
    rssUrl: `${api}/public/feed?tenantID=${encodeURIComponent(tenant.code3Digits)}`,
    navigation: defaultNavigation(bandIds.length > 0),
  };
}

const UNKNOWN_SITE_TEXT: Record<SiteLanguage, { title: string; body: string }> = {
  en: { title: 'Site not configured', body: 'No artist is linked to this address yet. Set it in Dashboard > Tenant > URL.' },
  pt: { title: 'Site não configurado', body: 'Nenhum artista está ligado a este endereço. Defina-o em Dashboard > Tenant > URL.' },
  fr: { title: 'Site non configuré', body: 'Aucun artiste n’est encore lié à cette adresse. Définissez-la dans Dashboard > Tenant > URL.' },
};

/** Plain page shown when the tenant cannot be resolved (Angular is not started). */
export function renderStartupError(error: unknown, doc: Document = document): void {
  const lang = preferredLanguage();
  const unknown = error instanceof UnknownSiteError;
  const text = unknown
    ? UNKNOWN_SITE_TEXT[lang]
    : {
        en: { title: 'Temporarily unavailable', body: 'The site could not be loaded. Please try again in a few minutes.' },
        pt: { title: 'Temporariamente indisponível', body: 'Não foi possível carregar o site. Tente novamente em alguns minutos.' },
        fr: { title: 'Temporairement indisponible', body: 'Le site n’a pas pu être chargé. Réessayez dans quelques minutes.' },
      }[lang];
  console.error(error);
  doc.documentElement.lang = lang;
  doc.title = text.title;
  const main = doc.createElement('main');
  main.className = 'ml-page artistic-error';
  const h1 = doc.createElement('h1');
  h1.className = 'ml-section__title';
  h1.textContent = text.title;
  const p = doc.createElement('p');
  p.textContent = text.body;
  main.append(h1, p);
  if (unknown) {
    const code = doc.createElement('code');
    code.className = 'ml-muted';
    code.textContent = (error as UnknownSiteError).siteUrl;
    main.append(code);
  }
  doc.querySelector('app-root')?.replaceWith(main);
}
