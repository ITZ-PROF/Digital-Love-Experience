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
    const clientIp = request.headers.get('cf-connecting-ip');
    if (clientIp) headers.set('x-client-ip', clientIp);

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

export default {
    async fetch(request, env) {
        const { pathname } = new URL(request.url);
        if (pathname === '/api' || pathname.startsWith('/api/')) {
            return proxyToBackend(request, env);
        }
        return env.ASSETS.fetch(request);
    },
};
