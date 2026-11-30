export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Forward all /api/* requests to your Render backend
    if (url.pathname.startsWith('/api/')) {
      const targetUrl = new URL(url.pathname + url.search, 'https://onrender.com');
      return fetch(new Request(targetUrl, request));
    }

    // Serve your React static files for everything else
    return env.ASSETS.fetch(request);
  }
};
