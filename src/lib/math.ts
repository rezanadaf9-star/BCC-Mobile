// Study Notes math -> readable plain text (fractions a/b, roots with a root sign, unicode scripts when possible). Pure, unit-tested.
export type MathNode = { tag: string; text?: string; children?: MathNode[] };
export const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', '−': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ', i: 'ⁱ' };
export const SUB: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎' };
export const mapAll = (s: string, m: Record<string, string>) => (s.split('').every(ch => m[ch]) ? s.split('').map(ch => m[ch]).join('') : null);

/** Math -> readable plain text (fractions as a/b, roots with √, scripts as unicode when possible). Depth/size are capped like the website. */
export function mathText(nodes: MathNode[] | undefined, depth = 0): string {
  if (!Array.isArray(nodes) || depth > 20) return '';
  const wrap = (s: string) => (/^[\w.]+$/.test(s) ? s : `(${s})`);
  return nodes.slice(0, 500).map(n => {
    const k = n.children ? n.children.map(x => mathText([x], depth + 1)) : [];
    switch (n?.tag) {
      case 'mfrac': return `${wrap(k[0] ?? '')}⁄${wrap(k[1] ?? '')}`;
      case 'msqrt': return `√(${k.join('')})`;
      case 'mroot': return `${mapAll(k[1] ?? '', SUP) ?? `^(${k[1]})`}√(${k[0] ?? ''})`;
      case 'msup': return `${k[0] ?? ''}${mapAll(k[1] ?? '', SUP) ?? `^(${k[1] ?? ''})`}`;
      case 'msub': return `${k[0] ?? ''}${mapAll(k[1] ?? '', SUB) ?? `_(${k[1] ?? ''})`}`;
      case 'msubsup': return `${k[0] ?? ''}${mapAll(k[1] ?? '', SUB) ?? `_(${k[1] ?? ''})`}${mapAll(k[2] ?? '', SUP) ?? `^(${k[2] ?? ''})`}`;
      case 'mrow': return k.join('');
      case 'mi': case 'mn': case 'mo': case 'mtext': return n.children ? k.join('') : n.text ?? '';
      default: return '';
    }
  }).join('');
}
