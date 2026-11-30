// Cloudflare Pages Function: proxies https://<site>/api/* to the Express backend.
// Set BACKEND_URL in Pages → Settings → Variables and Secrets (e.g. https://your-api.onrender.com).
// /api/auth/me  →  ${BACKEND_URL}/auth/me
export async function onRequest({ request, env }) {
    if (!env.BACKEND_URL) {
        return new Response(JSON.stringify({ status: 'error', message: 'BACKEND_URL is not configured.' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }

    const incoming = new URL(request.url);
    const target = new URL(env.BACKEND_URL);
    const basePath = target.pathname.replace(/\/$/, '');
    target.pathname = basePath + incoming.pathname.replace(/^\/api/, '');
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
