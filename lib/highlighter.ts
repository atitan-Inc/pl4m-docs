import { createShikiFactory } from 'fumadocs-core/highlight/shiki';

/**
 * A Shiki highlighter with five languages in it, instead of every language
 * Shiki ships.
 *
 * `fumadocs-openapi`'s default renderer uses `defaultShikiFactory`, which calls
 * Shiki's `createHighlighter()` — and that pulls the full bundle. It cost **two
 * 790 KB client chunks**, which on inspection contained grammars for Emacs Lisp
 * and everything else nobody is going to paste into this site. A docs site
 * cannot carry 1.5 MB of JavaScript and keep a performance score.
 *
 * So the languages are listed. `json` and `http` are what the API reference
 * renders; `bash`, `javascript` and `python` are the three code samples. Adding
 * a sixth is one line here plus one in `codeUsages` — and the failure mode of
 * forgetting is a code block rendered unhighlighted, not a broken page.
 */
export const shikiFactory = createShikiFactory({
  async init(options) {
    const [{ createHighlighterCore }, { createJavaScriptRegexEngine }] = await Promise.all([
      import('shiki/core'),
      import('shiki/engine/javascript'),
    ]);

    return createHighlighterCore({
      langs: [
        import('@shikijs/langs/json'),
        import('@shikijs/langs/http'),
        import('@shikijs/langs/bash'),
        import('@shikijs/langs/javascript'),
        import('@shikijs/langs/python'),
      ],
      themes: [import('@shikijs/themes/github-light'), import('@shikijs/themes/github-dark')],
      langAlias: options?.langAlias,
      engine: createJavaScriptRegexEngine(),
    });
  },
});
