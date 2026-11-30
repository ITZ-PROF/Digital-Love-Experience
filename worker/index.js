// Cloudflare Worker: proxies /api/* to the Express backend and serves the React build for everything else.
// /api/auth/me  →  ${BACKEND_URL}/auth/me
async function proxyToBackend(request, env) {
    if (!env.BACKEND_URL) {
        return Response.json({ status: 'error', message: 'BACKEND_URL is not configured.' }, { status: 500 });
    }

    const incoming = new URL(request.url);
    const target = new URL(env.BACKEND_URL);
    target.pathname = target.pathname.replace(/\/$/, '') + incoming.pathname.replace(/^\/api/, '');
    target.search = incoming.search;

    const headers = new Headers(request.headers);
    headers.delete('host');
    const clientIp = request.headers.get('cf-connecting-ip');
    if (clientIp) headers.set('x-forwarded-for', clientIp);
    headers.set('x-forwarded-host', incoming.host);
    headers.set('x-forwarded-proto', 'https');

    const hasBody = !['GET', 'HEAD'].includes(request.method);

    return fetch(target.toString(), {
        method: request.method,
        headers,
        body: hasBody ? request.body : undefined,
        redirect: 'manual',
    });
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
