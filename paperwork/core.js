/*
 * CVC patient paperwork core (Colleyville Chiropractic | CVC Spine)
 *
 * Shared by every program's post-exam paperwork (NeuroPath today; chiro, shockwave and
 * weight loss can reuse it): builds letter pages in the clinic paperwork style, flows
 * blocks of content onto as many pages as they need, captures a signature, and turns
 * the pages into a PDF. A program supplies only its words (see neuropath/paperwork.js).
 *
 * Nothing here stores patient data; everything stays in memory.
 */
(function (root) {
  'use strict';
  const BASE = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src)
    ? new URL('.', document.currentScript.src).href : '';
  const LOGO = BASE ? new URL('../cvc-logo-olive.png', BASE).href : 'cvc-logo-olive.png';
  const FONTS = 'https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MONTHS = {
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
  };
  function ymd(d) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || ''));
    if (m) return { y: +m[1], mo: +m[2] - 1, d: +m[3] };
    const x = new Date();
    return { y: x.getFullYear(), mo: x.getMonth(), d: x.getDate() };
  }
  const fmtDate = (d, lang) => { const p = ymd(d); return lang === 'es' ? p.d + ' de ' + MONTHS.es[p.mo] + ' de ' + p.y : MONTHS.en[p.mo] + ' ' + p.d + ', ' + p.y; };
  const fmtShort = (d, lang) => { const p = ymd(d); return lang === 'es' ? p.d + ' ' + MONTHS.es[p.mo].slice(0, 3) : MONTHS.en[p.mo].slice(0, 3) + ' ' + p.d; };
  /** yyyy-mm-dd plus n days (calendar math in UTC so a time zone can't shift the day). */
  function addDays(d, n) {
    const p = ymd(d), t = new Date(Date.UTC(p.y, p.mo, p.d + n));
    return t.getUTCFullYear() + '-' + String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0');
  }
  const money = n => '$' + Math.round(n).toLocaleString('en-US');

  // Clinic paperwork style (same palette and type as the NeuroPath plan sheet), on pages that grow in number as needed.
  const CSS = `
:root{--sage:#2F5C43;--sage-dk:#1e3d2c;--sage-md:#4a7c5e;--sage-lt:#B8D8C4;--sage-xl:#EAF4EE;
 --gold:#C08A32;--gold-dk:#9e7028;--gold-lt:#fdf3e3;--cream:#f6faf7;
 --ink:#182820;--ink-md:#3b4e41;--ink-sm:#5f7266;--border:#c8dcd0;--border-lt:#e2ede7}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#fff}
body{color:var(--ink);font:13px/1.45 'DM Sans',system-ui,sans-serif}
@page{size:letter;margin:0}
#flow{position:absolute;left:-20000px;top:0;width:700px}
.page{position:relative;width:816px;height:1056px;margin:0 auto;background:#fff;padding:43px 58px 26px;overflow:hidden;display:flex;flex-direction:column}
.page+.page{margin-top:14px}
.body{flex:1;min-height:0;overflow:hidden}
.top{display:flex;align-items:center;gap:16px;padding-bottom:10px;border-bottom:2px solid var(--sage);flex:none}
.top img{width:66px;height:auto;flex:none}
.top .who{flex:1}
.eyebrow{font-size:11px;font-weight:600;color:var(--gold-dk);letter-spacing:.04em}
.top h1{font-family:'DM Serif Display',Georgia,serif;font-weight:400;font-size:36px;line-height:1.05;margin:2px 0 0;color:var(--sage-dk)}
.top .sub{font-size:13.5px;color:var(--ink-md);margin-top:4px}
.top.mini{padding-bottom:6px;border-bottom-width:1.5px}
.top.mini img{width:38px}
.top.mini h1{font-size:20px}
.meta{display:flex;flex-wrap:wrap;gap:6px 22px;margin:10px 0 0;font-size:12px;color:var(--ink-sm);flex:none}
.meta b{color:var(--ink);font-weight:600}
.blk{padding-top:1px}
h2{font-family:'DM Serif Display',Georgia,serif;font-weight:400;font-size:19px;line-height:1.15;color:var(--sage-dk);margin:12px 0 5px}
h3{font-size:13.5px;font-weight:700;margin:8px 0 4px;color:var(--sage-dk)}
p{margin:0 0 7px}
.lead{font-size:13px;color:var(--ink-md);margin:10px 0 2px;line-height:1.42}
ul,ol{margin:0 0 6px;padding-left:18px}
li{margin-bottom:3px;line-height:1.38;font-size:12.5px;color:var(--ink-md)}
li b{color:var(--ink)}
table{width:100%;border-collapse:collapse}
.kv td{padding:5px 8px;border-bottom:1px solid var(--border-lt);vertical-align:top;font-size:12.5px;color:var(--ink-md)}
.kv tr:first-child td{border-top:1px solid var(--border)}
.kv td.k{width:30%;color:var(--sage-dk);font-weight:600}
.kv td.k small{display:block;font-weight:500;font-size:11px;color:var(--gold-dk);margin-top:1px}
.kv td.amt{font-family:'DM Serif Display',Georgia,serif;font-size:20px;color:var(--sage-dk)}
.grid th{font-size:11.5px;font-weight:600;color:var(--sage-dk);padding:4px 6px;text-align:left;border-bottom:2px solid var(--sage)}
.grid td{font-size:12px;padding:5px 6px;border-bottom:1px solid var(--border);color:var(--ink-md);vertical-align:top}
.grid td.c{text-align:center}
.grid td.w{height:26px}
.grid td b{color:var(--ink)}
.two{display:flex;gap:18px}
.two>*{flex:1;min-width:0}
.box{border:1px solid var(--border);border-radius:10px;padding:8px 14px;margin:4px 0 6px}
.box.gold{border:1.5px solid var(--gold);background:var(--gold-lt)}
.box.sage{background:var(--sage-xl);border-color:var(--sage-lt)}
.box.red{border-left:4px solid #9e3b2f;background:#fbf1ef;border-radius:6px;border-top:0;border-right:0;border-bottom:0}
.box h3{margin-top:2px}
.term{margin:0 0 7px}
.term h3{margin:9px 0 3px}
.term p,.term li{font-size:12.3px;color:var(--ink-md)}
.small{font-size:11.5px;color:var(--ink-sm)}
.blank{display:inline-block;min-width:54px;border-bottom:1px solid var(--ink-sm);text-align:center;font-weight:600;color:var(--ink)}
.sigs{display:flex;gap:26px;margin-top:10px}
.sigs>div{flex:1}
.sigline{height:64px;border-bottom:1.5px solid var(--ink);display:flex;align-items:flex-end;justify-content:flex-start}
.sigline img{max-height:60px;max-width:100%}
.sigline .typed{font-family:'DM Serif Display',Georgia,serif;font-size:20px;color:var(--sage-dk);padding-bottom:4px}
.siglbl{font-size:11px;color:var(--ink-sm);margin-top:3px}
.sigrow{display:flex;gap:14px;margin-top:10px}
.sigrow>div{flex:1}
.sigrow .val{border-bottom:1px solid var(--ink-sm);min-height:22px;font-size:13px;font-weight:600;padding:2px 2px 1px}
.foot{flex:none;border-top:1px solid var(--border);padding-top:7px;margin-top:8px;font-size:10.5px;color:var(--ink-sm);display:flex;justify-content:space-between;gap:12px}
.foot b{color:var(--sage);font-weight:600}`;

  /**
   * A whole paperwork document as HTML. Blocks sit in a hidden #flow until paginate() moves them onto pages.
   * d = { lang, eyebrow, title, sub, meta:[[label, value]], blocks:[html], footNote?, logoUrl?, css? }
   */
  function docHtml(d) {
    const lang = d.lang === 'es' ? 'es' : 'en', logo = d.logoUrl || LOGO;
    const meta = (d.meta || []).filter(m => m && m[1]).map(m => '<span>' + esc(m[0]) + ': <b>' + esc(m[1]) + '</b></span>').join('');
    return '<!DOCTYPE html><html lang="' + lang + '"><head><meta charset="UTF-8"><meta name="viewport" content="width=816">' +
      '<title>' + esc(d.title) + '</title><link href="' + FONTS + '" rel="stylesheet"><style>' + CSS + (d.css || '') + '</style></head><body>' +
      '<template id="hdr"><header class="top"><img src="' + esc(logo) + '" alt="Colleyville Chiropractic"><div class="who">' +
      '<div class="eyebrow">' + esc(d.eyebrow) + '</div><h1>' + esc(d.title) + '</h1>' + (d.sub ? '<div class="sub">' + esc(d.sub) + '</div>' : '') + '</div></header>' +
      (meta ? '<div class="meta">' + meta + '</div>' : '') + '</template>' +
      '<template id="hdr2"><header class="top mini"><img src="' + esc(logo) + '" alt=""><div class="who"><div class="eyebrow">' + esc(d.eyebrow) + '</div><h1>' + esc(d.title) + '</h1></div></header></template>' +
      '<template id="ftr"><footer class="foot"><span><b>Colleyville Chiropractic | CVC Spine</b> · 1001 Glade Rd, Suite 120, Colleyville, TX 76034 · (817) 420-7696</span><span class="pn"></span></footer></template>' +
      '<div id="pages"></div><div id="flow">' + (d.blocks || []).map(b => '<div class="blk">' + b + '</div>').join('') + '</div>' +
      '<script type="application/json" id="pgword">' + JSON.stringify(lang === 'es' ? ['Página', 'de'] : ['Page', 'of']) + '</script>' +
      '</body></html>';
  }

  /**
   * Moves the blocks of a docHtml() document onto letter pages: as many as fit on each, the rest on the next page.
   * Runs on the document inside an iframe. Returns { pages:[element], overflow:[block index] } (a block too tall for one page is clipped).
   */
  function paginate(doc) {
    const host = doc.getElementById('pages'), flow = doc.getElementById('flow');
    if (!host || !flow) return { pages: Array.from(doc.querySelectorAll('.page')), overflow: [] };
    host.innerHTML = '';
    const tpl = id => doc.getElementById(id).content.cloneNode(true);
    const pages = [], overflow = [];
    const newPage = () => {
      const pg = doc.createElement('section'); pg.className = 'page';
      pg.appendChild(tpl(pages.length ? 'hdr2' : 'hdr'));
      const body = doc.createElement('main'); body.className = 'body'; pg.appendChild(body);
      pg.appendChild(tpl('ftr'));
      host.appendChild(pg); pages.push(pg);
      return body;
    };
    let body = newPage();
    Array.from(flow.children).forEach((blk, i) => {
      body.appendChild(blk);
      if (body.scrollHeight > body.clientHeight + 1 && body.children.length > 1) {
        body = newPage(); body.appendChild(blk);
      }
      if (body.scrollHeight > body.clientHeight + 1) overflow.push(i);
    });
    let words = ['Page', 'of'];
    try { words = JSON.parse(doc.getElementById('pgword').textContent); } catch (e) { /* default */ }
    pages.forEach((pg, i) => { const pn = pg.querySelector('.pn'); if (pn) pn.textContent = pages.length > 1 ? words[0] + ' ' + (i + 1) + ' ' + words[1] + ' ' + pages.length : ''; });
    return { pages, overflow };
  }

  // ───────────────────────── iframe helpers (browser) ─────────────────────────
  async function settle(d) {
    await Promise.all(Array.from(d.images).map(im => im.complete && im.naturalWidth ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
    if (d.fonts) {
      await Promise.all(['400 13px "DM Sans"', '500 13px "DM Sans"', '600 13px "DM Sans"', '700 13px "DM Sans"', '400 19px "DM Serif Display"']
        .map(s => d.fonts.load(s).catch(() => null)));
      await d.fonts.ready;
    }
  }
  function frameLoad(f, html, ms) {
    return new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('The page took too long to load.')), ms || 20000);
      f.onload = () => { clearTimeout(t); res(f.contentDocument); };
      f.srcdoc = html;
    });
  }

  /**
   * Shows a document inside a visible iframe, paginated and scaled to the frame's width (for a patient to read before signing).
   * Returns the pagination result.
   */
  async function show(frame, html) {
    const d = await frameLoad(frame, html);
    await settle(d);
    const r = paginate(d);
    await settle(d);
    const fit = () => {
      const w = frame.clientWidth || 816, s = Math.min(1, w / 830);
      d.body.style.zoom = String(s);
      frame.style.height = Math.ceil((r.pages.length * 1070) * s + 8) + 'px';
    };
    fit();
    frame._fit = fit;
    return r;
  }

  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src.split('/').pop()));
      document.head.appendChild(s);
    });
  }
  let libs = null;
  function loadLibs() {
    if (root.html2canvas && root.PDFLib) return Promise.resolve();
    const v = n => new URL('../neuropath/vendor/' + n, BASE).href;
    return libs || (libs = Promise.all([
      root.html2canvas ? 0 : loadScript(v('html2canvas.min.js')),
      root.PDFLib ? 0 : loadScript(v('pdf-lib.min.js'))
    ]).catch(e => { libs = null; throw e; }));
  }

  /** Lays a document out off-screen, paginates it, and photographs each page. Returns { jpegs, overflow }. */
  async function rasterize(html) {
    await loadLibs();
    const f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;left:-12000px;top:0;width:830px;height:1100px;border:0;';
    document.body.appendChild(f);
    try {
      const d = await frameLoad(f, html);
      await settle(d);
      const r = paginate(d);
      await settle(d);
      const jpegs = [];
      for (const pg of r.pages) {
        const canvas = await root.html2canvas(pg, {
          scale: 2.5, backgroundColor: '#ffffff', useCORS: true, logging: false,
          width: 816, height: 1056, windowWidth: 830, windowHeight: 1100
        });
        jpegs.push(canvas.toDataURL('image/jpeg', 0.9));
      }
      return { jpegs, overflow: r.overflow };
    } finally { f.remove(); }
  }

  function setMeta(doc, title) {
    doc.setTitle(title); doc.setAuthor('Colleyville Chiropractic | CVC Spine'); doc.setCreator('CVC waiting room');
    doc.setProducer('CVC waiting room'); doc.setCreationDate(new Date());
  }

  /** Page photos → PDF bytes (one letter page each). */
  async function jpegsPdf(jpegs, title, PDFLib) {
    const L = PDFLib || root.PDFLib, doc = await L.PDFDocument.create();
    for (const j of jpegs) {
      const img = await doc.embedJpg(j);
      doc.addPage([612, 792]).drawImage(img, { x: 0, y: 0, width: 612, height: 792 });
    }
    setMeta(doc, title);
    return doc.save();
  }

  /** HTML document → PDF bytes. Throws if a block didn't fit on a page (so nothing goes out clipped). */
  async function pdf(html, title) {
    const r = await rasterize(html);
    if (r.overflow.length) throw new Error('Part of "' + title + '" is too long for one page. Shorten the notes and try again.');
    return jpegsPdf(r.jpegs, title);
  }

  /** Several PDFs (bytes) → one. */
  async function merge(parts, title, PDFLib) {
    const L = PDFLib || root.PDFLib, out = await L.PDFDocument.create();
    for (const bytes of parts.filter(Boolean)) {
      const src = await L.PDFDocument.load(bytes);
      (await out.copyPages(src, src.getPageIndices())).forEach(p => out.addPage(p));
    }
    setMeta(out, title);
    return out.save();
  }

  function b64(bytes) {
    let s = '';
    const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  }

  // ───────────────────────── signature pad (finger, stylus or mouse) ─────────────────────────
  /** Turns a <canvas> into a signature pad. Returns { empty(), png(), clear() }. onInk fires on each stroke start. */
  function sigPad(c, onInk) {
    const dpr = root.devicePixelRatio || 1, w = c.offsetWidth || 600, h = c.offsetHeight || 170;
    c.width = w * dpr; c.height = h * dpr;
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr); ctx.strokeStyle = '#182820'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    c.style.touchAction = 'none';
    let draw = false, lx = 0, ly = 0, ink = 0;
    const xy = e => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    c.addEventListener('pointerdown', e => { e.preventDefault(); draw = true; const p = xy(e); lx = p.x; ly = p.y; try { c.setPointerCapture(e.pointerId); } catch (x) { /* older Safari */ } if (onInk) onInk(); });
    c.addEventListener('pointermove', e => {
      if (!draw) return; e.preventDefault(); const p = xy(e);
      ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(p.x, p.y); ctx.stroke();
      ink += Math.abs(p.x - lx) + Math.abs(p.y - ly); lx = p.x; ly = p.y;
    });
    const up = () => { draw = false; };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', up);
    return {
      empty: () => ink < 25, // a tap or a dot isn't a signature
      png: () => c.toDataURL('image/png'),
      clear: () => { ctx.clearRect(0, 0, c.width, c.height); ink = 0; }
    };
  }

  const api = { BASE, LOGO, CSS, esc, fmtDate, fmtShort, addDays, money, docHtml, paginate, show, loadLibs, rasterize, jpegsPdf, pdf, merge, b64, sigPad };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CVCPaper = api;
})(typeof window !== 'undefined' ? window : globalThis);
