import { source } from '@/lib/source';
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
} from 'fumadocs-ui/layouts/notebook/page';
import { notFound } from 'next/navigation';
import { getMDXComponents } from '@/components/mdx';
import type { Metadata } from 'next';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import type { OpenAPIPageProps_Preloaded } from 'fumadocs-openapi/ui';
import { OpenAPIPage } from '@/components/api-page';
import { openapi } from '@/lib/openapi';
import { appName, docsUrl, getPageImageUrl } from '@/lib/shared';

export default async function Page(props: PageProps<'/[[...slug]]'>) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const MDX = page.data.body;

  // The generated API pages render `<OpenAPIPage document="pl4m" …/>` and name
  // the document by id, so the document itself has to reach the component.
  // It is bound here rather than inside `api-page.tsx` because loading it is a
  // server concern and `OpenAPIPage` is a client component: this page reads the
  // document and hands it over as a prop.
  const preloaded =
    '_openapi' in page.data ? await openapi.preloadOpenAPIPage(page) : undefined;

  return (
    <DocsPage toc={page.data.toc} full={page.data.full}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
      {/* "Copy as markdown" and nothing else. There is deliberately no edit
          link: this site is generated from a private repo, so one would 404
          for every reader. The copy button is the useful half anyway — an
          agent reading these pages wants the markdown, not the chrome. */}
      <div className="flex flex-row items-center gap-2 border-b pb-6">
        <MarkdownCopyButton markdownUrl={`/llms.mdx${page.url}.md`} />
      </div>
      <DocsBody>
        <MDX
          components={getMDXComponents({
            a: createRelativeLink(source, page),
            ...(preloaded && {
              OpenAPIPage: (props: Omit<OpenAPIPageProps_Preloaded, 'preloaded'>) => (
                <OpenAPIPage {...props} {...preloaded} />
              ),
            }),
          })}
        />
      </DocsBody>
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(
  props: PageProps<'/[[...slug]]'>,
): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  return {
    title: page.data.title,
    description: page.data.description,
    alternates: { canonical: `${docsUrl}${page.url}` },
    openGraph: {
      title: page.data.title,
      description: page.data.description,
      url: `${docsUrl}${page.url}`,
      siteName: appName,
      images: getPageImageUrl(page).url,
    },
  };
}
