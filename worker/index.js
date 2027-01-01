// Cloudflare Worker: proxies /api/* to the Express backend and serves the React build for everything else.
// /api/auth/me  →  ${BACKEND_URL}/auth/me
const FORWARDED_HEADERS = [
    'accept',
    'accept-language',
    'authorization',
    'content-type',
    'cookie',
    'origin',
    'referer',
    'user-agent',
    'x-paystack-signature',
];

async function proxyToBackend(request, env) {
    if (!env.BACKEND_URL) {
        return Response.json({ status: 'error', message: 'BACKEND_URL is not configured.' }, { status: 500 });
    }

    const incoming = new URL(request.url);
    const target = new URL(env.BACKEND_URL);
    target.pathname = target.pathname.replace(/\/$/, '') + incoming.pathname.replace(/^\/api/, '');
    target.search = incoming.search;

    // Forward only what the backend needs. Copying every incoming header (cf-*, x-forwarded-host, ...)
    // makes Render's edge reject the request with a 502 (x-render-routing: no-deploy).
    const headers = new Headers();
    for (const name of FORWARDED_HEADERS) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
    }
    // The backend only sees Cloudflare's address, shared by every visitor. Forward the real one,
    // with the shared secret that tells the backend this header came from us (rate limits use it).
    const clientIp = request.headers.get('cf-connecting-ip');
    if (clientIp && env.PROXY_SHARED_SECRET) {
        headers.set('x-client-ip', clientIp);
        headers.set('x-proxy-secret', env.PROXY_SHARED_SECRET);
    }

    const hasBody = !['GET', 'HEAD'].includes(request.method);

    const upstream = await fetch(target.toString(), {
        method: request.method,
        headers,
        body: hasBody ? request.body : undefined,
        redirect: 'manual',
    });

    // Diagnostic header: shows which backend host the Worker forwarded to.
    const response = new Response(upstream.body, upstream);
    response.headers.set('x-dle-proxy-target', target.host);
    if (!upstream.ok) console.error(`Proxy ${request.method} ${target} -> ${upstream.status}`);
    return response;
}

// ---------- Personalised link previews for shared experiences ----------
// Link unfurlers (WhatsApp, iMessage, Slack...) don't run JavaScript, so /share/:token pages get
// their og:/twitter: tags rewritten here with the recipient's name and the occasion's own image.

const SHARE_PATH = /^\/share\/([A-Za-z0-9_-]{1,200})\/?$/;
const SHARE_LOOKUP_TIMEOUT_MS = 2500;
const SHARE_LOOKUP_CACHE_SECONDS = 600;
/**
 * Link-preview wording (and image, if the occasion has one) for each occasion. An occasion without
 * its own description says "Tap to open your present".
 */
const SHARE_PREVIEWS = {
    birthday: {
        title: (recipient) => `A birthday surprise for ${recipient} 🎁`,
        image: '/og-birthday-reveal.png?v=1',
        imageAlt: 'Make A Wish: a birthday present waiting to be opened',
    },
    christmas: {
        title: (recipient) => `A Christmas surprise for ${recipient} 🎄`,
    },
    anniversary: {
        title: (recipient) => `An anniversary surprise for ${recipient} 💞`,
        description: (sender) => `${sender} wrote you an anniversary letter. Tap to open it.`,
        image: '/og-anniversary.png?v=1',
        imageAlt: 'Happy Anniversary: a sealed letter with a heart seal, waiting to be opened',
    },
};

/** Fetches the public shared experience, cached briefly so repeated unfurls don't hit the backend. */
async function lookupSharedExperience(token, env, ctx) {
    if (!env.BACKEND_URL) return null;
    const lookupUrl = `${env.BACKEND_URL.replace(/\/$/, '')}/experiences/share/${encodeURIComponent(token)}`;
    const cache = caches.default;
    const cacheKey = new Request(lookupUrl);

    let response = await cache.match(cacheKey);
    if (!response) {
        try {
            response = await fetch(lookupUrl, {
                // Tells the backend this is a link preview, not the recipient opening their gift.
                headers: { accept: 'application/json', 'x-dle-link-preview': '1' },
                signal: AbortSignal.timeout(SHARE_LOOKUP_TIMEOUT_MS),
            });
        } catch (error) {
            console.error(`Share preview lookup failed: ${error}`);
            return null;
        }
        if (!response.ok) return null;
        const cacheable = new Response(response.clone().body, response);
        cacheable.headers.set('cache-control', `public, max-age=${SHARE_LOOKUP_CACHE_SECONDS}`);
        cacheable.headers.delete('set-cookie');
        ctx.waitUntil(cache.put(cacheKey, cacheable));
    }

    try {
        const payload = await response.json();
        return payload?.data?.experience ?? null;
    } catch {
        return null;
    }
}

function setContent(content) {
    return { element: (element) => element.setAttribute('content', content) };
}

async function serveSharePage(request, env, ctx, token) {
    const page = await env.ASSETS.fetch(request);
    const isHtml = (page.headers.get('content-type') || '').includes('text/html');
    if (!page.ok || !isHtml) return page;

    const experience = await lookupSharedExperience(token, env, ctx);
    const occasion = String(experience?.occasion || '').toLowerCase();
    const preview = Object.hasOwn(SHARE_PREVIEWS, occasion) ? SHARE_PREVIEWS[occasion] : null;
    if (!preview) return page;

    const url = new URL(request.url);
    const recipient = String(experience.recipientName || '').trim().slice(0, 80) || 'someone special';
    const sender = String(experience.creatorName || '').trim().slice(0, 80);
    const title = preview.title(recipient);
    const description = preview.description
        ? preview.description(sender || 'Someone')
        : `${sender || 'Someone'} made something special for you. Tap to open your present.`;
    const pageUrl = `${url.origin}${url.pathname}`;

    let rewriter = new HTMLRewriter()
        .on('title', { element: (element) => element.setInnerContent(title) })
        .on('meta[property="og:title"], meta[name="twitter:title"]', setContent(title))
        .on('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', setContent(description));
    // Occasions without their own preview image keep the site's default one.
    if (preview.image) {
        const image = new URL(preview.image, url.origin).toString();
        rewriter = rewriter
            .on('meta[property="og:image"], meta[property="og:image:secure_url"], meta[name="twitter:image"]', setContent(image))
            .on('meta[property="og:image:alt"], meta[name="twitter:image:alt"]', setContent(preview.imageAlt));
    }
    const rewritten = rewriter
        .on('meta[property="og:url"]', setContent(pageUrl))
        .on('link[rel="canonical"]', { element: (element) => element.setAttribute('href', pageUrl) })
        .transform(page);

    const response = new Response(rewritten.body, rewritten);
    // The page now contains a recipient's name: keep it out of shared caches and search results.
    response.headers.set('cache-control', 'private, no-store');
    response.headers.set('x-robots-tag', 'noindex');
    return response;
}

export default {
    async fetch(request, env, ctx) {
        const { pathname } = new URL(request.url);
        if (pathname === '/api' || pathname.startsWith('/api/')) {
            return proxyToBackend(request, env);
        }
        const shareMatch = request.method === 'GET' ? SHARE_PATH.exec(pathname) : null;
        if (shareMatch) {
            return serveSharePage(request, env, ctx, shareMatch[1]);
        }
        return env.ASSETS.fetch(request);
    },
};
