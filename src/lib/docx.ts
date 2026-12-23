import JSZip from 'jszip';
import ReactNativeBlobUtil from 'react-native-blob-util';

/** Uzun sənəddə əvvəl və son hissə saxlanır — açar adətən sonda olur. */
const MAX_TEXT = 60_000;

export class DocxError extends Error {}

export function isDocx(file: { name: string; type?: string | null }) {
  return /\.docx$/i.test(file.name) || Boolean(file.type?.includes('wordprocessingml'));
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decode(text: string) {
  return text.replace(/&(#x?[0-9a-f]+|\w+);/gi, (whole, code: string) => {
    if (code[0] !== '#') return ENTITIES[code] ?? whole;
    const value = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return Number.isFinite(value) ? String.fromCodePoint(value) : whole;
  });
}

const clean = (text: string) => text.replace(/\s+/g, ' ').trim();

/** `word/document.xml` → mətn: abzaslar sətir-sətir, cədvəllər "| xana | xana |" kimi. */
export function documentXmlText(xml: string): string {
  const out: string[] = [];
  let tables = 0;
  let inText = false;
  let paragraph = '';
  let cell: string[] = [];
  let row: string[] = [];

  for (const [token] of xml.matchAll(/<[^>]+>|[^<]+/g)) {
    if (token[0] !== '<') {
      if (inText) paragraph += decode(token);
      continue;
    }
    const match = /^<(\/?)w:(\w+)[^>]*?(\/?)>$/.exec(token);
    if (!match) continue;
    const closing = match[1] === '/';
    const empty = match[3] === '/';
    switch (match[2]) {
      case 't':
        inText = !closing && !empty;
        break;
      case 'tab':
      case 'br':
        paragraph += ' ';
        break;
      case 'p':
        if (!closing) break;
        if (tables > 0) cell.push(paragraph);
        else if (clean(paragraph)) out.push(clean(paragraph));
        paragraph = '';
        break;
      case 'tbl':
        if (!empty) tables += closing ? -1 : 1;
        break;
      // Cədvəl içindəki cədvəl xarici xananın mətninə qatılır.
      case 'tc':
        if (closing && tables === 1) {
          row.push(clean(cell.join(' ')));
          cell = [];
        }
        break;
      case 'tr':
        if (closing && tables === 1) {
          if (row.some(Boolean)) out.push(`| ${row.join(' | ')} |`);
          row = [];
        }
        break;
      default:
    }
  }

  const text = out.join('\n');
  return text.length > MAX_TEXT ? `${text.slice(0, 15_000)}\n…\n${text.slice(-45_000)}` : text;
}

/** Word (.docx) faylının mətni. Fayl telefondan çıxmır — serverə yalnız mətn göndərilir. */
export async function docxText(uri: string): Promise<string> {
  let zip: JSZip;
  try {
    const base64 = await ReactNativeBlobUtil.fs.readFile(uri, 'base64');
    zip = await JSZip.loadAsync(String(base64), { base64: true });
  } catch {
    throw new DocxError('Bu, Word (.docx) faylı deyil. Köhnə .doc faylını Word-də .docx kimi saxlayın.');
  }
  const entry = zip.file('word/document.xml');
  if (!entry) throw new DocxError('Bu, Word (.docx) faylı deyil.');
  return documentXmlText(await entry.async('string'));
}
