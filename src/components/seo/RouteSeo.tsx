import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const SITE_URL = 'https://digitalloveexperience.live';
const SITE_NAME = 'Digital Love Experience';
const DEFAULT_DESCRIPTION =
  'Turn your memories, your journey, and your unspoken feelings into a beautiful digital experience made just for them. Create a personalized page for any special moment, with photos, a heartfelt letter, and one shareable link.';

interface PageSeo {
  title: string;
  description?: string;
  /** Private or thin pages that Google should not list. */
  noindex?: boolean;
}

const PUBLIC_PAGES: Record<string, PageSeo> = {
  '/': {
    title: `${SITE_NAME} | Personalized Experiences for Every Occasion`,
  },
  '/birthday': {
    title: `Birthday Experience Template | ${SITE_NAME}`,
    description:
      'See a sample personalized birthday experience: a hero photo, a heartfelt letter, and a beautiful page made just for them. Create your own in minutes.',
  },
  '/contact': {
    title: `Contact Us | ${SITE_NAME}`,
    description: `Get in touch with the ${SITE_NAME} team. Choose the contact option that works best for you.`,
  },
  // Placeholder content while pricing is under maintenance; remove noindex once it has real content.
  '/pricing': { title: `Pricing | ${SITE_NAME}`, noindex: true },
  '/login': { title: `Sign In | ${SITE_NAME}`, noindex: true },
};

function getPageSeo(pathname: string): PageSeo {
  if (PUBLIC_PAGES[pathname]) return PUBLIC_PAGES[pathname];
  if (pathname === '/dashboard') return { title: `My Experiences | ${SITE_NAME}`, noindex: true };
  if (pathname === '/form') return { title: `Create an Experience | ${SITE_NAME}`, noindex: true };
  if (pathname === '/form/templates') return { title: `Choose a Template | ${SITE_NAME}`, noindex: true };
  // Shared experiences are personal pages behind unlisted links; keep them out of search results.
  if (pathname.startsWith('/share/')) return { title: `A Special Experience For You | ${SITE_NAME}`, noindex: true };
  return { title: SITE_NAME, noindex: true };
}

function setMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function setCanonical(href: string) {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!element) {
    element = document.createElement('link');
    element.rel = 'canonical';
    document.head.appendChild(element);
  }
  element.href = href;
}

/** Keeps the document title, description, canonical URL and robots directive in sync with the route. */
export default function RouteSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const { title, description = DEFAULT_DESCRIPTION, noindex = false } = getPageSeo(pathname);
    const url = `${SITE_URL}${pathname === '/' ? '/' : pathname.replace(/\/$/, '')}`;

    document.title = title;
    setMeta('name', 'description', description);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', url);
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    setCanonical(url);
  }, [pathname]);

  return null;
}
