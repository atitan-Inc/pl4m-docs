'use client';

import { createOpenAPIPageBase } from 'fumadocs-openapi/ui/base';
import { createCodeUsageGeneratorRegistry } from 'fumadocs-openapi/requests/generators';
import { curl } from 'fumadocs-openapi/requests/generators/curl';
import { javascript } from 'fumadocs-openapi/requests/generators/javascript';
import { python } from 'fumadocs-openapi/requests/generators/python';
import { shikiFactory } from '@/lib/highlighter';

/**
 * The renderer for the generated API reference pages.
 *
 * A client module: `createOpenAPIPageBase()` builds a client component, so the
 * call has to happen on the client even though the page importing it renders on
 * the server.
 *
 * Three deliberate departures from the defaults:
 *
 * **The playground is off.** It would put a request builder on every operation,
 * and the first thing it asks for is a personal API token — which it would then
 * send from the reader's browser to `app.pl4m.com`, cross-origin, which the API
 * does not allow. A control that cannot work is worse than no control.
 *
 * **`createOpenAPIPageBase` rather than `createOpenAPIPage`**, with its own
 * highlighter: the convenience version bundles every Shiki grammar. See
 * `lib/highlighter.ts`.
 *
 * **Three code samples, not nine.** curl, JavaScript and Python. Each language
 * in the list is a Shiki grammar in the client bundle, and the remaining six
 * would be carried by every reader to be seen by very few.
 */
const codeUsages = createCodeUsageGeneratorRegistry();
codeUsages.add('curl', curl);
codeUsages.add('javascript', javascript);
codeUsages.add('python', python);

export const OpenAPIPage = createOpenAPIPageBase({
  playground: { enabled: false },
  showResponseSchema: true,
  shiki: shikiFactory,
  codeUsages,
});
