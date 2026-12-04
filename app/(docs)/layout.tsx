import { source } from '@/lib/source';
import { DocsLayout } from 'fumadocs-ui/layouts/notebook';
import { baseOptions } from '@/lib/layout.shared';

/**
 * The notebook layout rather than the plain docs one, for the header.
 *
 * The docs layout has no top bar: its nav links land in the sidebar, where a
 * `button` link is drawn as another list item. pl4m.com has a header with the
 * wordmark on the left and the app on the right, and this is the layout that
 * has one — `nav.mode: 'top'` keeps it across the full width rather than
 * tucking it above the sidebar.
 */
export default function Layout({ children }: LayoutProps<'/'>) {
  return (
    <DocsLayout
      tree={source.getPageTree()}
      {...baseOptions()}
      nav={{ ...baseOptions().nav, mode: 'top' }}
    >
      {children}
    </DocsLayout>
  );
}
