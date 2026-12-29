import { useEffect, useState } from 'react';
import { apiFetch, DEMO_MODE } from './api-client';
import { defaultSettings, normalizeSettings, type SiteSettings } from './site-settings';
import { products as bundledProducts } from './catalog';

const fallback = () => defaultSettings(bundledProducts);

/** Configurações do site (linhas, catálogo, marcas, contato e textos) mantidas no /admin. */
export function useSiteSettings(): SiteSettings {
  const [site, setSite] = useState<SiteSettings>(fallback);
  useEffect(() => {
    let alive = true;
    const load = () =>
      apiFetch('/api/site')
        .then((r) => (r.ok ? (r.json() as Promise<{ settings?: unknown }>) : null))
        .then((d) => { if (alive) setSite(d?.settings ? normalizeSettings(d.settings, fallback()) : fallback()); })
        .catch(() => {});
    load();
    // No modo demonstração o admin avisa as abas abertas do site quando salva.
    let channel: BroadcastChannel | null = null;
    if (DEMO_MODE && typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('carol-demo:' + (import.meta.env.BASE_URL || '/'));
      channel.onmessage = (e) => { if (e.data === 'site') load(); };
    }
    return () => { alive = false; channel?.close(); };
  }, []);
  return site;
}
