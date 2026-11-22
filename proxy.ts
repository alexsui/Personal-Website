import { NextResponse, type NextRequest } from 'next/server';
import { LOCALE_COOKIE } from '@/lib/i18n/config';
import { negotiateLocale, proxyDecision, UNMATCHED_PATH } from '@/lib/i18n/paths';

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const decision = proxyDecision(url.pathname);

  switch (decision.type) {
    case 'negotiate': {
      url.pathname = `/${negotiateLocale(request.cookies.get(LOCALE_COOKIE)?.value, request.headers.get('accept-language'))}`;
      const response = NextResponse.redirect(url, 307);
      response.headers.set('Vary', 'Cookie, Accept-Language');
      response.headers.set('Cache-Control', 'private, no-store');
      return response;
    }
    case 'redirect':
      url.pathname = decision.pathname; // The query string is kept on the clone; browsers keep the fragment.
      return NextResponse.redirect(url, 308);
    case 'not-found':
      // Keep the requested URL but render the 404 document.
      url.pathname = UNMATCHED_PATH;
      url.search = '';
      return NextResponse.rewrite(url);
    default:
      return NextResponse.next();
  }
}

export const config = {
  // Everything except /zh, /en, API routes, framework files and paths with a file extension.
  matcher: ['/((?!zh(?:/|$)|en(?:/|$)|api(?:/|$)|_next/|.*\\.).*)'],
};
