import { useLayoutEffect, useRef, useState } from 'react';

const tools = [
  ['Bold', 'bold', 'B'], ['Italic', 'italic', 'I'], ['Underline', 'underline', 'U'], ['Strikethrough', 'strikeThrough', 'S'], ['Code block', 'formatBlock', '</>', 'pre'],
  ['Bulleted list', 'insertUnorderedList', '• List'], ['Numbered list', 'insertOrderedList', '1. List'],
  ['Quote', 'formatBlock', '❝', 'blockquote'],
  ['Align left', 'justifyLeft', '⇤'], ['Align center', 'justifyCenter', '≡'],
  ['Align right', 'justifyRight', '⇥'], ['Remove formatting', 'removeFormat', 'Tx'],
];

export function cleanHtml(html) {
  const document = new DOMParser().parseFromString(html, 'text/html');
  const allowed = new Set(['H1', 'PRE', 'CODE', 'S', 'STRIKE', 'P', 'DIV', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'H2', 'H3', 'A', 'IMG', 'HR', 'SPAN']);
  for (const node of Array.from(document.body.querySelectorAll('*')).reverse()) {
    if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'SVG', 'MATH'].includes(node.tagName)) {
      node.remove();
      continue;
    }
    if (!allowed.has(node.tagName)) {
      node.replaceWith(...node.childNodes);
      continue;
    }
    for (const attribute of Array.from(node.attributes)) {
      const safeLink = node.tagName === 'A' && attribute.name === 'href' && /^(https?:\/\/|mailto:)/i.test(attribute.value);
      const safeImage = node.tagName === 'IMG' && attribute.name === 'src' && /^data:image\/(png|jpeg|gif|webp);base64,/i.test(attribute.value);
      const safeAlt = node.tagName === 'IMG' && attribute.name === 'alt';
      const safeAlignment = attribute.name === 'style' && /^text-align:\s*(left|center|right);?$/i.test(attribute.value);
      if (!safeLink && !safeImage && !safeAlt && !safeAlignment) node.removeAttribute(attribute.name);
    }
  }
  return document.body.innerHTML;
}

export default function RichTextEditor({ initialValue = '', onChange = () => {}, onBusyChange = () => {}, maxImageMB = null, label = 'Full Description' }) {
  const editor = useRef(null);
  const selection = useRef(null);
  const media = useRef(null);
  const [mode, setMode] = useState('visual');
  const [html, setHtml] = useState(() => cleanHtml(initialValue));
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState('');
  const visualHtml = useRef(cleanHtml(initialValue));

  useLayoutEffect(() => {
    if (mode === 'visual' && editor.current) editor.current.innerHTML = visualHtml.current;
  }, [mode]);

  function rememberSelection() {
    const current = window.getSelection();
    if (current.rangeCount && editor.current?.contains(current.anchorNode)) selection.current = current.getRangeAt(0).cloneRange();
  }

  function command(name, value) {
    editor.current.focus();
    if (selection.current && editor.current.contains(selection.current.commonAncestorContainer)) {
      const current = window.getSelection();
      current.removeAllRanges();
      current.addRange(selection.current);
    }
    document.execCommand(name, false, value);
    visualHtml.current = editor.current.innerHTML;
    onChange(cleanHtml(visualHtml.current));
    rememberSelection();
  }

  function switchMode(next) {
    if (mode === next) return;
    const cleaned = cleanHtml(mode === 'visual' ? editor.current.innerHTML : html);
    visualHtml.current = cleaned;
    setHtml(cleaned);
    onChange(cleaned);
    selection.current = null;
    setMode(next);
  }

  async function addMedia(event) {
    const files = Array.from(event.target.files);
    onBusyChange(true);
    try {
    for (const file of files) {
      if (!(maxImageMB ? /^image\/(png|jpeg|webp)$/ : /^image\/(png|jpeg|gif|webp)$/).test(file.type)) {
        setError('Choose PNG, JPEG, GIF, or WebP images.');
        continue;
      }
      if (maxImageMB && file.size > maxImageMB * 1024 * 1024) { setError('Each image must be at most ' + maxImageMB + ' MB.'); continue; }
      const url = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      }).catch(() => null);
      if (!url) {
        setError('The image could not be read.');
        continue;
      }
      command('insertImage', url);
    }
    } finally { onBusyChange(false); event.target.value = ''; }
  }

  const buttonClass = 'rounded border border-[var(--border)] px-3 py-2 text-sm font-bold text-[var(--heading)] hover:bg-[var(--surface-raised)] focus-visible:outline-2 focus-visible:outline-[var(--accent-text)]';

  return (
    <div className={expanded ? 'fixed inset-4 z-[100] flex flex-col overflow-auto rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 shadow-xl' : ''}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <button type="button" disabled={mode === 'code'} onClick={() => { setError(''); media.current.click(); }} className={buttonClass + ' disabled:opacity-40'}>▧ Add media</button>
        <input ref={media} type="file" accept="image/png,image/jpeg,image/gif,image/webp" multiple className="hidden" onChange={addMedia} aria-label="Add images to description" />
        <div role="group" aria-label="Editor mode" className="flex gap-1">
          {['visual', 'code'].map((tab) => <button key={tab} type="button" aria-pressed={mode === tab} onClick={() => switchMode(tab)} className={buttonClass + ' capitalize aria-pressed:bg-[var(--surface)]'}>{tab}</button>)}
          <button type="button" aria-pressed={expanded} onClick={() => setExpanded(!expanded)} className={buttonClass}>{expanded ? 'Exit full screen' : 'Full screen'}</button>
        </div>
      </div>
      {error && <p role="alert" className="mb-2 text-sm text-[var(--danger)]">{error}</p>}
      <div className="overflow-hidden rounded-lg border border-[var(--border)]">
        {mode === 'visual' && (
          <div role="toolbar" aria-label="Text formatting" className="flex flex-wrap items-center gap-1 border-b border-[var(--border)] bg-[var(--surface)] p-2">
            <select aria-label="Paragraph format" className={buttonClass + ' bg-[var(--background)]'} defaultValue="p" onMouseDown={rememberSelection} onChange={(event) => command('formatBlock', event.target.value)}>
              <option value="p">Paragraph</option><option value="h1">Heading 1</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option>
            </select>
            {tools.map(([label, name, symbol, value]) => <button key={label} type="button" title={label} aria-label={label} onMouseDown={(event) => event.preventDefault()} onClick={() => command(name, value)} className={buttonClass}>{symbol}</button>)}
            <button type="button" className={buttonClass} onMouseDown={(event) => event.preventDefault()} onClick={() => {
              const url = window.prompt('Link URL (https://...)');
              if (url && /^https?:\/\//i.test(url)) command('createLink', url);
            }}>Link</button>
            <button type="button" className={buttonClass} onMouseDown={(event) => event.preventDefault()} onClick={() => command('unlink')}>Unlink</button>
          </div>
        )}
        {mode === 'visual' ? (
          <div key="visual" ref={editor} contentEditable suppressContentEditableWarning role="textbox" aria-label={label} aria-multiline="true" className="rich-text-content min-h-80 bg-[var(--background)] p-4 text-[var(--body)] outline-none focus:ring-2 focus:ring-inset focus:ring-[var(--accent-text)]" onInput={() => { visualHtml.current = editor.current.innerHTML; onChange(cleanHtml(visualHtml.current)); }} onBlur={rememberSelection} onKeyUp={rememberSelection} onMouseUp={rememberSelection} onPaste={(event) => {
            event.preventDefault();
            command('insertText', event.clipboardData.getData('text/plain'));
          }} />
        ) : (
          <textarea aria-label="Full Description HTML code" value={html} onChange={(event) => { setHtml(event.target.value); onChange(cleanHtml(event.target.value)); }} className="min-h-80 w-full bg-[var(--background)] p-4 font-mono text-sm text-[var(--body)] outline-none focus:ring-2 focus:ring-inset focus:ring-[var(--accent-text)]" />
        )}
      </div>
    </div>
  );
}
