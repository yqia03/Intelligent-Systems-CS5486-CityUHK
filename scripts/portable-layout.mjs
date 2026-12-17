import { parse, all, attr } from './lib.mjs';

// Wrap inline math in the portable book's existing scrolling style. Only insert tags:
// serializing the whole document would rewrite MathML, embedded styles and offline indexes.
export function portableLayout(source) {
  const doc = parse(source, { sourceCodeLocationInfo: true });
  const targets = all(doc, node => node.tagName === 'math' && attr(node, 'display') === 'inline' &&
    ['p', 'li', 'figcaption'].includes(node.parentNode?.tagName));
  let offset = 0, output = '';
  for (const node of targets) {
    const {startOffset, endOffset} = node.sourceCodeLocation;
    if (startOffset < offset) throw new Error('Overlapping mathematics');
    output += source.slice(offset, startOffset) + '<span class="math-inline-scroll" data-portable-math>' +
      source.slice(startOffset, endOffset) + '</span>';
    offset = endOffset;
  }
  return output + source.slice(offset);
}
