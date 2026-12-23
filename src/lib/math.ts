import katex from 'katex';

/** Mətndə `$...$` və ya `$$...$$` LaTeX parçası varmı. */
export function hasMath(text: string | null | undefined): boolean {
  return Boolean(text) && /\$[^$]+\$/.test(text as string);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Veb `MathText.renderSegments` ilə eyni qayda: `$$...$$` blok, `$...$` sətirdaxili.
 * LaTeX səhv olsa parça mətn kimi qalır (throwOnError: false).
 */
export function renderMathHtml(text: string): string {
  const parts = text.split(/(\$\$[^$]+\$\$|\$[^$]+\$)/g);
  return parts
    .map(part => {
      const isBlock = part.startsWith('$$') && part.endsWith('$$') && part.length > 4;
      const isInline = !isBlock && part.startsWith('$') && part.endsWith('$') && part.length > 2;
      if (!isBlock && !isInline) return escapeHtml(part).replace(/\n/g, '<br>');

      const formula = isBlock ? part.slice(2, -2) : part.slice(1, -1);
      try {
        return katex.renderToString(formula, { displayMode: isBlock, throwOnError: false, output: 'html' });
      } catch {
        return escapeHtml(part);
      }
    })
    .join('');
}
