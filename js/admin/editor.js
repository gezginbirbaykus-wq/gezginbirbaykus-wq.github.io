/**
 * admin/editor.js — Zengin metin editörü (contenteditable + execCommand)
 */

const editorId       = 'ilce-aciklama-editor';
const hiddenId       = 'ilce-aciklama';
const fontSelectId   = 'editor-font';
const puntoSelectId  = 'editor-punto';

export function editorBagla() {
  const editor      = document.getElementById(editorId);
  const hidden      = document.getElementById(hiddenId);
  const fontSelect  = document.getElementById(fontSelectId);
  const puntoSelect = document.getElementById(puntoSelectId);
  if (!editor) return;
  if (!hidden) { console.error('Editor hidden input bulunamadı:', hiddenId); return; }

  const sync = () => { hidden.value = editor.innerHTML; };

  editor.addEventListener('input',    sync);
  editor.addEventListener('keyup',    _durumGuncelle);
  editor.addEventListener('mouseup',  _durumGuncelle);

  fontSelect.addEventListener('change', () => {
    const font = fontSelect.value;
    if (!font) return;
    editor.focus();
    document.execCommand('fontName', false, font);
    sync();
  });

  puntoSelect.addEventListener('change', () => {
    const pt = puntoSelect.value;
    if (!pt) return;
    editor.focus();
    const sel = window.getSelection();
    if (sel.rangeCount && !sel.isCollapsed) {
      const range = sel.getRangeAt(0);
      const span  = document.createElement('span');
      span.style.fontSize = pt + 'pt';
      try {
        range.surroundContents(span);
      } catch {
        span.appendChild(range.extractContents());
        range.insertNode(span);
      }
      sync();
    }
  });
}

export function editorToggle(komut) {
  document.getElementById(editorId)?.focus();
  document.execCommand(komut, false, null);
  _durumGuncelle();
  document.getElementById(hiddenId).value = document.getElementById(editorId).innerHTML;
}

export function editorFotoEkle() {
  const sayi = prompt('Kaçıncı içerik fotoğrafını eklemek istiyorsun?', '1');
  if (!sayi) return;
  document.getElementById(editorId)?.focus();
  document.execCommand('insertText', false, `[foto:${sayi}]`);
  document.getElementById(hiddenId).value = document.getElementById(editorId).innerHTML;
}

export function editorTemizle() {
  document.getElementById(editorId)?.focus();
  document.execCommand('removeFormat', false, null);
  document.getElementById(hiddenId).value = document.getElementById(editorId).innerHTML;
}

export function editorDoldur(html) {
  const editor = document.getElementById(editorId);
  if (editor) editor.innerHTML = html || '';
  document.getElementById(hiddenId).value = html || '';
}

export function editorSifirla() {
  editorDoldur('');
  const fontSelect  = document.getElementById(fontSelectId);
  const puntoSelect = document.getElementById(puntoSelectId);
  if (fontSelect)  fontSelect.selectedIndex  = 0;
  if (puntoSelect) puntoSelect.selectedIndex = 0;
}

function _durumGuncelle() {
  const sel = window.getSelection();
  if (!sel?.rangeCount) return;
  const node = sel.anchorNode?.parentElement;
  if (!node) return;

  const fontSelect  = document.getElementById(fontSelectId);
  const puntoSelect = document.getElementById(puntoSelectId);

  const font    = getComputedStyle(node).fontFamily.replace(/['"]/g, '').split(',')[0].trim();
  const fontIdx = [...fontSelect.options].findIndex(o => o.value.toLowerCase() === font.toLowerCase());
  fontSelect.selectedIndex = fontIdx >= 0 ? fontIdx : 0;

  const px      = parseFloat(getComputedStyle(node).fontSize);
  const pt      = Math.round(px * 0.75);
  const ptOpts  = [...puntoSelect.options].map(o => parseInt(o.value));
  const closest = ptOpts.reduce((p, c) => Math.abs(c - pt) < Math.abs(p - pt) ? c : p, ptOpts[1] ?? 12);
  puntoSelect.value = closest || '';

  document.getElementById('btn-bold')     ?.classList.toggle('editor-btn-aktif', document.queryCommandState('bold'));
  document.getElementById('btn-italic')   ?.classList.toggle('editor-btn-aktif', document.queryCommandState('italic'));
  document.getElementById('btn-underline')?.classList.toggle('editor-btn-aktif', document.queryCommandState('underline'));
}
