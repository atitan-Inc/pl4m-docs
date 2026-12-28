import type { Metadata } from 'next';
import { Instrument_Sans, JetBrains_Mono } from 'next/font/google';
import { Provider } from '@/components/provider';
import { appName, docsUrl } from '@/lib/shared';
import './global.css';

/**
 * pl4m.com's two faces, loaded the same way it loads them. Self-hosted by
 * `next/font`, so there is no request to a font CDN at runtime.
 */
const sans = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-instrument-sans',
  display: 'swap',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(docsUrl),
  title: {
    default: appName,
    template: `%s — ${appName}`,
  },
  description:
    'How to publish from your agent to Platform: connect over MCP, use the CLI, and call the API.',
  /**
   * The card *type*, site-wide. Each docs page sets its own title, description
   * and image in `generateMetadata`, and Next falls back to the page's title
   * and description for the Twitter tags — but `card` is a decision about the
   * whole site, and without it every page shares as a small square thumbnail
   * rather than as the 1200x630 card it generates.
   */
  twitter: { card: 'summary_large_image' },
  /**
   * The default card, for anything that is not a docs page — which today is
   * the 404. It had none at all: shared into a channel it was a bare link.
   *
   * It points at the index page's own generated card rather than at a new
   * `app/opengraph-image.tsx`. Two reasons, and the second is the one that
   * decided it: the index card already says "pl4m docs", so a second drawing
   * of the same thing would be a second design to keep in step; and the
   * `opengraph-image` file convention names its route with **no extension**,
   * which Cloudflare's asset server then sends with no `Content-Type` — and no
   * crawler renders an image it was not told is an image. pl4m.com fixes that
   * in its Worker. This site has no Worker (`docs/deploy.md`), so the fix
   * would have to be a `public/_headers` rule that `wrangler dev` does not
   * apply and nobody could verify before it shipped. `/og/image.png` is a real
   * `.png` and needs none of it.
   */
  openGraph: { images: `${docsUrl}/og/image.png` },
};

export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <body className="flex min-h-screen flex-col">
        <Provider>{children}</Provider>
      </body>
    </html>
  );
}
