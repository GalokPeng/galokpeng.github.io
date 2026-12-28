import { DurableObject } from 'cloudflare:workers';

// All pages share one object. Synchronous storage keeps increments atomic,
// including when two browsers load the site at the same time.
export class SiteTotals extends DurableObject {
  totals(visit) {
    const storage = this.ctx.storage.kv;
    const counts = storage.get('totals') ?? {views: 0, visitors: 0};
    if (visit) {
      counts.views++;
      if (visit === 'first') counts.visitors++;
      storage.put('totals', counts);
    }
    return counts;
  }
}

const headers = {'Cache-Control': 'no-store', 'Cross-Origin-Resource-Policy': 'same-origin'};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/site-totals') return new Response(null, {status: 404});
    let visit = null;
    if (request.method === 'POST') {
      const h = request.headers;
      const kind = h.get('X-Galok-Visit');
      if (h.get('Origin') !== url.origin || !['first', 'view'].includes(kind)) {
        return new Response(null, {status: 403, headers});
      }
      if (h.get('DNT') !== '1' && h.get('Sec-GPC') !== '1' &&
          !/bot\b|crawler|spider|headless|lighthouse|preview/i.test(h.get('User-Agent') ?? '')) {
        visit = kind;
      }
    } else if (request.method !== 'GET') {
      return new Response(null, {status: 405, headers: {...headers, Allow: 'GET, POST'}});
    }
    const store = env.TRAFFIC.getByName('galok.cn');
    return Response.json(await store.totals(visit), {headers});
  }
};
