import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { appUrl, siteUrl } from './shared';

/**
 * The header.
 *
 * Two outward links and nothing else: back to pl4m.com, and through to the
 * dashboard. There is no "Log in" — the dashboard is one address whether or not
 * you have a session, so two buttons would be two names for the same page.
 *
 * No `githubUrl`, and no edit link on a page: the repo behind this site is
 * private, so an "Edit this page" link would be a 404 for everybody who can
 * read the page.
 */
export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <span className="address text-lg tracking-tight">
          Platform <span className="text-fd-muted-foreground">docs</span>
        </span>
      ),
      url: '/',
    },
    links: [
      {
        type: 'main',
        text: 'pl4m.com',
        url: siteUrl,
        external: true,
      },
      {
        // `custom` rather than `button`: in this layout's header a `button`
        // link renders as another piece of plain text next to pl4m.com, and the
        // whole point of this one is that it reads as the way through to the
        // product. The styling is pl4m.com's own header button — ink that turns
        // ultramarine on hover.
        type: 'custom',
        children: (
          <a
            href={appUrl}
            rel="noreferrer noopener"
            className="inline-flex items-center rounded bg-fd-foreground px-4 py-1.5 text-sm text-fd-background transition-colors hover:bg-fd-primary"
          >
            Dashboard
          </a>
        ),
      },
    ],
  };
}
