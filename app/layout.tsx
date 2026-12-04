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
    'How to publish from your agent to pl4m: connect over MCP, use the CLI, and call the API.',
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
