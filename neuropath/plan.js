/*
 * NeuroPath plan sheet + packet (Colleyville Chiropractic | CVC Spine)
 *
 * Used by waiting.html at the end of a NeuroPath Exam. From the picks in the
 * Recommendation card it builds, in English or Spanish:
 *   1. the patient's one-page plan sheet (clinic paperwork style), and
 *   2. the packet: plan sheet + What to Expect + program guide page 1 (no prices).
 * Both are PDFs. waiting.html sends them with the signed note to the Google
 * script, which saves them in Signed Notes next to the note, ready for Jane.
 *
 * Prices are NOT in this file (the site is public). They come from the NP_PRICES
 * script property (Apps Script) through the doctor-only "npPrices" call.
 * Nothing here stores patient data; everything stays in memory.
 */
(function (root) {
  'use strict';
  const BASE = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src)
    ? new URL('.', document.currentScript.src).href : '';

  const TIERS = ['Essentials', 'Standard', 'Complete'];
  const KITS = ['Premium', 'Gut Health', 'Gut Health+'];
  /** Device picks per program. Complete is fixed: 2 Anodyne + ReBuilder 2407. */
  const DEVICES = {
    Essentials: [['Best fit', 'Decide at start'], ['Anodyne', 'Anodyne'], ['TheraRay', 'TheraRay'], ['ReBuilder 2407', 'ReBuilder 2407']],
    Standard: [['Either', 'Anodyne or TheraRay'], ['Anodyne', 'Anodyne'], ['TheraRay', 'TheraRay']],
    Complete: []
  };

  /** Fill in defaults so a half-picked plan still builds: kit Premium, device "decide at start", visits in the program. */
  function norm(p) {
    p = p || {};
    const tier = TIERS.indexOf(p.tier) > -1 ? p.tier : '';
    const kit = KITS.indexOf(p.kit) > -1 ? p.kit : '';
    const devs = (DEVICES[tier] || []).map(d => d[0]);
    const device = tier === 'Complete' ? '' : (devs.indexOf(p.device) > -1 ? p.device : (devs[0] || ''));
    const visits = tier === 'Essentials' || !tier ? 'none' : (p.visits === 'insurance' ? 'insurance' : 'program');
    return { tier, kit, device, visits, lang: p.lang === 'es' ? 'es' : (p.lang === 'en' ? 'en' : '') };
  }

  /** Program price and paid-in-full price from the price table (NP_PRICES script property). Null if anything's missing. */
  function price(P, plan) {
    const n = norm(plan);
    if (!P || !P.tiers || !n.tier || !n.kit) return null;
    const base = (P.tiers[n.tier] || {})[n.kit];
    if (base == null || isNaN(+base)) return null;
    const off = n.visits === 'insurance' ? +((P.visitValue || {})[n.tier] || 0) : 0;
    const list = +base - off;
    const pif = Math.round(list * (1 - (P.pifDiscount != null ? +P.pifDiscount : 0.05)));
    return { list, pif, visitsOff: off };
  }

  const money = n => '$' + Math.round(n).toLocaleString('en-US');

  /** Plain-English device line for the chart note. */
  function devicesText(plan) {
    const n = norm(plan);
    if (n.tier === 'Complete') return '2 Anodyne + ReBuilder 2407';
    const light = { Anodyne: '1 Anodyne', TheraRay: '1 TheraRay', Either: '1 Anodyne or TheraRay (pick at start)' }[n.device];
    if (n.tier === 'Standard') return light + ' + ReBuilder 2407';
    if (n.tier === 'Essentials') return n.device === 'ReBuilder 2407' ? 'ReBuilder 2407' : n.device === 'Best fit' ? '1 best-fit device (pick at start)' : light;
    return '';
  }

  // ───────────────────────── words (EN / ES) ─────────────────────────
  const MONTHS = {
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
  };
  function dateParts(d) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || ''));
    if (m) return { y: +m[1], mo: +m[2] - 1, d: +m[3] };
    const x = new Date();
    return { y: x.getFullYear(), mo: x.getMonth(), d: x.getDate() };
  }
  const fmtDate = (d, lang) => { const p = dateParts(d); return lang === 'es' ? p.d + ' de ' + MONTHS.es[p.mo] + ' de ' + p.y : MONTHS.en[p.mo] + ' ' + p.d + ', ' + p.y; };
  const fmtMonth = (d, lang) => { const p = dateParts(d); return lang === 'es' ? MONTHS.es[p.mo] + ' de ' + p.y : MONTHS.en[p.mo] + ' ' + p.y; };
  const joinList = (a, lang) => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + (lang === 'es' ? ' y ' : ' and ') + a[a.length - 1];

  const SYM = [ // exam symptom types → words, in the order we say them
    ['burn', /Burning/, 'burning', 'el ardor'],
    ['tingle', /Tingling|Pins|Electric/, 'tingling', 'el hormigueo'],
    ['numb', /Numbness|Loss of feeling/, 'numbness', 'el entumecimiento'],
    ['pain', /Sharp|Aching|Hypersensitivity/, 'pain', 'el dolor'],
    ['cold', /^Cold$/, 'cold feeling', 'la sensación de frío']
  ];

  /** "calm the burning and tingling in your feet, improve your circulation and help you feel steadier on your feet" */
  function goal(np, lang) {
    np = np || {};
    const types = np.type || [], locs = np.loc || [], bal = np.bal || {};
    const words = SYM.filter(s => types.some(t => s[1].test(t))).slice(0, 3).map(s => lang === 'es' ? s[3] : s[2]);
    const feet = locs.some(l => /foot|leg/.test(l)), hands = locs.some(l => /hand|forearm/.test(l));
    const where = feet && hands ? (lang === 'es' ? 'sus pies y manos' : 'your feet and hands')
      : feet ? (lang === 'es' ? 'sus pies' : 'your feet') : hands ? (lang === 'es' ? 'sus manos' : 'your hands') : '';
    const steady = types.some(t => /Balance|Falls/.test(t)) || /sway|Could not/.test([bal.eo, bal.ec].join(' ')) ||
      (bal.falls && bal.falls !== 'No falls');
    const parts = [];
    if (lang === 'es') {
      parts.push(words.length ? 'calmar ' + joinList(words, 'es') + (where ? ' en ' + where : '') : 'calmar sus síntomas' + (where ? ' en ' + where : ''));
      parts.push('mejorar su circulación');
      parts.push(steady ? 'ayudarle a sentirse más firme al caminar' : 'apoyar la salud de sus nervios');
    } else {
      parts.push(words.length ? 'calm the ' + joinList(words, 'en') + (where ? ' in ' + where : '') : 'calm your nerve symptoms' + (where ? ' in ' + where : ''));
      parts.push('improve your circulation');
      parts.push(steady ? 'help you feel steadier on your feet' : 'support your nerve health');
    }
    return joinList(parts, lang);
  }

  const T = {
    en: {
      eyebrow: t => 'NeuroPath · ' + t + ' plan', h1: 'Your personal plan', sub: 'Everything we discussed at your visit, on one page.',
      prepared: 'Prepared for', date: 'Date', doctor: 'Your doctor',
      lead: (f, g) => f + ', thank you for trusting us today. This is the plan we chose together to ' + g + '.',
      incH: 'What your plan includes', invH: 'Your investment', measH: 'How we measure your progress', stepsH: 'Your first steps',
      rb: ['Nerve re-education', 'ReBuilder 2407 stimulator', 'Gentle electrical stimulation at home, with a signal designed to mimic your nerves’ natural signals. The device is yours to keep.'],
      light: { Anodyne: '1 Anodyne unit', TheraRay: '1 TheraRay unit', Either: '1 Anodyne or TheraRay unit', two: '2 Anodyne units' },
      lightK: 'Photobiomodulation',
      lightD: 'Infrared light at home to boost local circulation and ease discomfort. The device is yours to keep.',
      lightEither: 'Infrared light at home to boost local circulation and ease discomfort. We pick the right unit for you from your exam. The device is yours to keep.',
      lightTwo: 'Infrared light at home to boost local circulation and ease discomfort. Two units let you treat two areas at the same time. The devices are yours to keep.',
      best: ['Your home device', '1 best-fit device', 'Infrared light (Anodyne or TheraRay) or the ReBuilder nerve stimulator, matched to your exam. The device is yours to keep.'],
      kitK: k => k + ' nutrition kit', kitS: '3-month supply',
      kitD: { Premium: 'Targeted nutritional support for nerve health, matched to your exam.',
        'Gut Health': 'Targeted nutritional support for nerve health, plus gut support, matched to your exam.',
        'Gut Health+': 'Targeted nutritional support for nerve health, plus advanced gut support, matched to your exam.' },
      visK: 'Weekly visits in our office', visProg: '12 visits, included', visIns: 'Billed to your insurance',
      visStd: 'Focused visits once a week for 12 weeks: vibration, compression and red light.',
      visComp: 'Focused visits once a week for 12 weeks: vibration, compression and red light, plus shockwave therapy at each visit.',
      visInsD: 'Your weekly visits with us are billed to your health insurance as usual, under the terms of your plan. They are not included in the program price.',
      pifL: 'PAID IN FULL · SAVE 5%', pifD: (one, vis) => 'One payment to start. Includes your ' + (one ? 'device' : 'devices') + (vis ? ', your 3-month kit and your 12 visits.' : ' and your 3-month kit.'),
      listL: 'PROGRAM PRICE', listD: 'The same program, without the paid-in-full discount.',
      finL: 'FINANCING', finA: 'CareCredit or Cherry', finD: 'Monthly payments, subject to approval and terms.',
      day1: 'Day 1', wk12: 'Week 12', mPain: 'Pain (0 to 10)', mMono: 'Sensation (monofilament)', mBal: 'Balance test',
      measNote: 'At week 12 we review your results together and decide the next step.',
      steps: (one, vis) => ['Call us to schedule your start.',
        'At your first appointment we hand you your ' + (one ? 'device' : 'devices') + ' and kit and show you how to use them.',
        'We take your Day 1 measurements.',
        vis ? 'Use your devices at home most days and keep up your weekly visits.' : 'Use your ' + (one ? 'device' : 'devices') + ' at home most days. At week 12 we repeat your tests.'],
      invH2: 'Bring your questions',
      inv: 'I know this is a big decision. If you or your family have questions, I’m happy to walk you through everything, in person or by phone. When you’re ready, call us at <span class="call">(817) 420-7696</span> and we’ll save your spot. The sooner we start, the better.',
      note: m => 'NeuroPath supports nerve health and does not replace your medical doctor. It is not a cure and everyone responds differently, which is why we measure your progress. Keep taking prescribed medications and managing your blood sugar as directed. Prices current as of ' + m + '.'
    },
    es: {
      eyebrow: t => 'NeuroPath · Plan ' + t, h1: 'Su plan personal', sub: 'Todo lo que hablamos en su consulta, en una sola página.',
      prepared: 'Preparado para', date: 'Fecha', doctor: 'Su doctor',
      lead: (f, g) => f + ', gracias por su confianza hoy. Este es el plan que elegimos juntos para ' + g + '.',
      incH: 'Lo que incluye su plan', invH: 'Su inversión', measH: 'Cómo medimos su progreso', stepsH: 'Sus primeros pasos',
      rb: ['Reeducación nerviosa', 'Estimulador ReBuilder 2407', 'Estimulación eléctrica suave en casa, con una señal diseñada para imitar las señales naturales de sus nervios. El equipo es suyo.'],
      light: { Anodyne: '1 equipo Anodyne', TheraRay: '1 equipo TheraRay', Either: '1 equipo Anodyne o TheraRay', two: '2 equipos Anodyne' },
      lightK: 'Fotobiomodulación',
      lightD: 'Luz infrarroja en casa para aumentar la circulación local y aliviar molestias. El equipo es suyo.',
      lightEither: 'Luz infrarroja en casa para aumentar la circulación local y aliviar molestias. Elegimos el equipo ideal para usted según su examen. El equipo es suyo.',
      lightTwo: 'Luz infrarroja en casa para aumentar la circulación local y aliviar molestias. Con dos equipos puede tratar dos áreas al mismo tiempo. Los equipos son suyos.',
      best: ['Su equipo en casa', '1 equipo ideal', 'Luz infrarroja (Anodyne o TheraRay) o el estimulador ReBuilder, según su examen. El equipo es suyo.'],
      kitK: k => 'Kit de nutrición ' + k, kitS: 'Para 3 meses',
      kitD: { Premium: 'Apoyo nutricional específico para la salud de sus nervios, según su examen.',
        'Gut Health': 'Apoyo nutricional específico para sus nervios, más apoyo intestinal, según su examen.',
        'Gut Health+': 'Apoyo nutricional específico para sus nervios, más apoyo intestinal avanzado, según su examen.' },
      visK: 'Sus visitas en la clínica', visProg: '12 visitas, incluidas', visIns: 'Facturadas a su seguro',
      visStd: 'Visitas enfocadas una vez por semana por 12 semanas: vibración, compresión y luz roja.',
      visComp: 'Visitas enfocadas una vez por semana por 12 semanas: vibración, compresión y luz roja, más ondas de choque en cada visita.',
      visInsD: 'Sus visitas semanales con nosotros se facturan a su seguro médico como de costumbre, según los términos de su plan. No están incluidas en el precio del programa.',
      pifL: 'PAGO COMPLETO · AHORRA 5%', pifD: (one, vis) => 'Un solo pago al empezar. Incluye ' + (one ? 'su equipo' : 'sus equipos') + (vis ? ', su kit de 3 meses y sus 12 visitas.' : ' y su kit de 3 meses.'),
      listL: 'PRECIO DEL PROGRAMA', listD: 'El mismo programa, sin el descuento de pago completo.',
      finL: 'FINANCIAMIENTO', finA: 'CareCredit o Cherry', finD: 'Pagos mensuales, sujeto a aprobación y términos.',
      day1: 'Día 1', wk12: 'Semana 12', mPain: 'Dolor (0 a 10)', mMono: 'Sensibilidad (monofilamento)', mBal: 'Prueba de equilibrio',
      measNote: 'En la semana 12 revisamos juntos sus resultados y decidimos el siguiente paso.',
      steps: (one, vis) => ['Llámenos para apartar su inicio.',
        'En su primera cita le entregamos ' + (one ? 'su equipo' : 'sus equipos') + ' y su kit, y le enseñamos a usarlos.',
        'Tomamos sus medidas del Día 1.',
        vis ? 'Use sus equipos en casa casi todos los días y siga con sus visitas semanales.' : 'Use ' + (one ? 'su equipo' : 'sus equipos') + ' en casa casi todos los días. En la semana 12 repetimos sus pruebas.'],
      invH2: 'Estamos para ayudarle',
      inv: 'Sé que es una decisión importante. Si usted o su familia tienen preguntas, con gusto les explico todo, en persona o por teléfono. Cuando quiera empezar, llámenos al <span class="call">(817) 420-7696</span> y apartamos su espacio. Entre más pronto empecemos, mejor.',
      note: m => 'NeuroPath apoya la salud de los nervios y no reemplaza a su médico. No es una cura y cada persona responde diferente, por eso medimos su progreso. Siga sus medicamentos recetados y el control de su azúcar. Precios vigentes a ' + m + '.'
    }
  };

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const CSS = `
:root{--sage:#2F5C43;--sage-dk:#1e3d2c;--sage-md:#4a7c5e;--sage-lt:#B8D8C4;--sage-xl:#EAF4EE;
 --gold:#C08A32;--gold-dk:#9e7028;--gold-lt:#fdf3e3;--cream:#f6faf7;
 --ink:#182820;--ink-md:#3b4e41;--ink-sm:#5f7266;--border:#c8dcd0;--border-lt:#e2ede7}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#fff}
body{color:var(--ink);font:13px/1.45 'DM Sans',system-ui,sans-serif}
.serif{font-family:'DM Serif Display',Georgia,serif;font-weight:400}
@page{size:letter;margin:0}
.page{position:relative;width:816px;height:1056px;margin:0 auto;background:#fff;padding:43px 58px 67px;overflow:hidden}
.top{display:flex;align-items:center;gap:16px;padding-bottom:10px;border-bottom:2px solid var(--sage)}
.top img{width:66px;height:auto;flex:none}
.top .who{flex:1}
.eyebrow{font-size:11px;font-weight:600;color:var(--gold-dk);letter-spacing:.04em}
.top h1{font-size:36px;line-height:1.05;margin:2px 0 0;color:var(--sage-dk)}
.top .sub{font-size:13.5px;color:var(--ink-md);margin-top:4px}
.meta{display:flex;gap:22px;margin:10px 0 0;font-size:12px;color:var(--ink-sm)}
.meta b{color:var(--ink);font-weight:600}
h2{font-family:'DM Serif Display',Georgia,serif;font-weight:400;font-size:19px;line-height:1.15;color:var(--sage-dk);margin:11px 0 5px}
h3{font-size:13.5px;font-weight:700;margin:0 0 5px;color:var(--sage-dk)}
p{margin:0 0 8px}
.lead{font-size:13px;color:var(--ink-md);margin:9px 0 2px;line-height:1.42}
.two{display:flex;gap:18px}
.two>*{flex:1}
ul{margin:0;padding-left:17px}
li{margin-bottom:3px;line-height:1.38;font-size:12.5px;color:var(--ink-md)}
table{width:100%;border-collapse:collapse}
.inc td{padding:4px 8px;border-bottom:1px solid var(--border-lt);vertical-align:top;font-size:12.5px;color:var(--ink-md)}
.inc tr:first-child td{border-top:1px solid var(--border)}
.inc td.k{width:34%;color:var(--sage-dk);font-weight:600}
.inc td.k small{display:block;font-weight:500;font-size:11px;color:var(--gold-dk);margin-top:1px}
.price{display:flex;gap:14px;margin-top:2px}
.price>div{flex:1;border-radius:10px;padding:8px 14px;border:1px solid var(--border)}
.price .pif{border:1.5px solid var(--gold);background:var(--gold-lt)}
.price .lbl{font-size:11.5px;font-weight:600;color:var(--ink-sm);letter-spacing:.02em}
.price .pif .lbl{color:var(--gold-dk)}
.price .amt{font-family:'DM Serif Display',Georgia,serif;font-size:30px;line-height:1.1;color:var(--sage-dk);margin:2px 0}
.price .pif .amt{color:var(--gold-dk)}
.price .amt.fin{font-size:20px;padding:7px 0 5px}
.price .det{font-size:11.5px;color:var(--ink-sm);line-height:1.35}
.meas th{font-size:11.5px;font-weight:600;color:var(--sage-dk);padding:3px 6px;text-align:center;border-bottom:2px solid var(--sage)}
.meas td{font-size:12.5px;padding:4px 6px;border-bottom:1px solid var(--border)}
.meas td:first-child{color:var(--ink);font-weight:500}
.meas td.blank{width:24%;border-left:1px solid var(--border-lt)}
.measwrap{position:relative}
.measwrap .wm{position:absolute;right:-10px;top:-6px;width:130px;height:124px;object-fit:contain;opacity:.045}
.small{font-size:11.5px;color:var(--ink-sm);margin:5px 0 0}
.invite{margin-top:10px;border-radius:10px;padding:9px 16px 4px;background:var(--sage);color:#fff}
.invite h3{color:#fff;font-family:'DM Serif Display',Georgia,serif;font-weight:400;font-size:19px;margin:0 0 4px}
.invite p{color:#eaf4ee;font-size:12.5px}
.invite .call{color:#fff;font-weight:700}
.sig{font-size:12.5px;color:#fff;margin-top:2px}
.note{font-size:10.5px;color:var(--ink-sm);margin:8px 0 0;line-height:1.38}
.foot{position:absolute;left:58px;right:58px;bottom:29px;border-top:1px solid var(--border);padding-top:7px;font-size:10.5px;color:var(--ink-sm);display:flex;justify-content:space-between;gap:12px}
.foot b{color:var(--sage);font-weight:600}`;

  /**
   * The plan sheet as a whole HTML document (one letter page, 816×1056 px).
   * d = { lang, first, last, date:'yyyy-mm-dd', plan:{tier,kit,device,visits}, np:{type,loc,bal}, prices, logoUrl? }
   */
  function html(d) {
    const lang = d.lang === 'es' ? 'es' : 'en', t = T[lang], n = norm(d.plan);
    if (!n.tier) throw new Error('Pick a program (Essentials, Standard or Complete).');
    if (!n.kit) throw new Error('Pick a nutrition kit.');
    const pr = price(d.prices, d.plan);
    if (!pr) throw new Error('Prices are not loaded. Update the Google script to v8 (see SETUP.md).');
    const logo = d.logoUrl || (BASE ? new URL('../cvc-logo-olive.png', BASE).href : 'cvc-logo-olive.png');
    const vis = n.visits === 'program', one = n.tier === 'Essentials';
    const rows = [];
    const row = (k, s, txt) => rows.push('<tr><td class="k">' + esc(k) + '<small>' + esc(s) + '</small></td><td>' + esc(txt) + '</td></tr>');
    if (n.tier !== 'Essentials' || n.device === 'ReBuilder 2407') row(t.rb[0], t.rb[1], t.rb[2]);
    if (n.tier === 'Complete') row(t.lightK, t.light.two, t.lightTwo);
    else if (n.tier === 'Essentials' && n.device === 'Best fit') row(t.best[0], t.best[1], t.best[2]);
    else if (n.device !== 'ReBuilder 2407') row(t.lightK, t.light[n.device], n.device === 'Either' ? t.lightEither : t.lightD);
    row(t.kitK(n.kit), t.kitS, t.kitD[n.kit]);
    if (n.visits === 'program') row(t.visK, t.visProg, n.tier === 'Complete' ? t.visComp : t.visStd);
    if (n.visits === 'insurance') row(t.visK, t.visIns, t.visInsD);
    const first = String(d.first || '').trim(), full = [first, String(d.last || '').trim()].filter(Boolean).join(' ');
    return '<!DOCTYPE html><html lang="' + lang + '"><head><meta charset="UTF-8">' +
      '<title>NeuroPath ' + esc(full) + '</title>' +
      '<link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap" rel="stylesheet">' +
      '<style>' + CSS + '</style></head><body><section class="page">' +
      '<header class="top"><img src="' + esc(logo) + '" alt="Colleyville Chiropractic"><div class="who">' +
      '<div class="eyebrow">' + esc(t.eyebrow(n.tier)) + '</div><h1 class="serif">' + esc(t.h1) + '</h1><div class="sub">' + esc(t.sub) + '</div></div></header>' +
      '<div class="meta"><span>' + t.prepared + ': <b>' + esc(full) + '</b></span><span>' + t.date + ': <b>' + esc(fmtDate(d.date, lang)) + '</b></span><span>' + t.doctor + ': <b>Dr. Rudy</b></span></div>' +
      '<p class="lead">' + esc(t.lead(first || full, goal(d.np, lang))) + '</p>' +
      '<h2>' + t.incH + '</h2><table class="inc">' + rows.join('') + '</table>' +
      '<h2>' + t.invH + '</h2><div class="price">' +
      '<div class="pif"><div class="lbl">' + t.pifL + '</div><div class="amt">' + money(pr.pif) + '</div><div class="det">' + esc(t.pifD(one, vis)) + '</div></div>' +
      '<div><div class="lbl">' + t.listL + '</div><div class="amt">' + money(pr.list) + '</div><div class="det">' + esc(t.listD) + '</div></div>' +
      '<div><div class="lbl">' + t.finL + '</div><div class="amt fin">' + esc(t.finA) + '</div><div class="det">' + esc(t.finD) + '</div></div></div>' +
      '<div class="two" style="margin-top:4px"><div class="measwrap"><img class="wm" src="' + esc(logo) + '" alt="">' +
      '<h2>' + t.measH + '</h2><table class="meas"><thead><tr><th></th><th>' + t.day1 + '</th><th>' + t.wk12 + '</th></tr></thead><tbody>' +
      [t.mPain, t.mMono, t.mBal].map(x => '<tr><td>' + esc(x) + '</td><td class="blank"></td><td class="blank"></td></tr>').join('') +
      '</tbody></table><p class="small">' + esc(t.measNote) + '</p></div>' +
      '<div><h2>' + t.stepsH + '</h2><ul>' + t.steps(one, vis).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div></div>' +
      '<div class="invite"><h3>' + t.invH2 + '</h3><p>' + t.inv + '</p><p class="sig">Dr. Rudy</p></div>' +
      '<p class="note">' + esc(t.note(fmtMonth(d.date, lang))) + '</p>' +
      '<footer class="foot"><span><b>Colleyville Chiropractic | CVC Spine</b> · 1001 Glade Rd, Suite 120, Colleyville, TX 76034</span><span>(817) 420-7696 · colleyvillechiropractic.com</span></footer>' +
      '</section></body></html>';
  }

  // ───────────────────────── PDF (browser) ─────────────────────────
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
    return libs || (libs = Promise.all([
      root.html2canvas ? 0 : loadScript(new URL('vendor/html2canvas.min.js', BASE).href),
      root.PDFLib ? 0 : loadScript(new URL('vendor/pdf-lib.min.js', BASE).href)
    ]).catch(e => { libs = null; throw e; }));
  }

  /** Lay the plan sheet out in an off-screen frame (its own styles and fonts) and photograph it as a JPEG. */
  async function rasterize(doc) {
    const f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;left:-12000px;top:0;width:816px;height:1056px;border:0;';
    const loaded = new Promise((res, rej) => { f.onload = res; setTimeout(() => rej(new Error('The plan sheet took too long to load.')), 20000); });
    f.srcdoc = doc;
    document.body.appendChild(f);
    try {
      await loaded;
      const d = f.contentDocument;
      await Promise.all(Array.from(d.images).map(im => im.complete && im.naturalWidth ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
      if (d.fonts) {
        await Promise.all(['400 13px "DM Sans"', '500 13px "DM Sans"', '600 13px "DM Sans"', '700 13px "DM Sans"', '400 19px "DM Serif Display"']
          .map(s => d.fonts.load(s).catch(() => null)));
        await d.fonts.ready;
      }
      const canvas = await root.html2canvas(d.querySelector('.page'), {
        scale: 2.5, backgroundColor: '#ffffff', useCORS: true, logging: false,
        width: 816, height: 1056, windowWidth: 816, windowHeight: 1056, scrollX: 0, scrollY: 0
      });
      return canvas.toDataURL('image/jpeg', 0.9);
    } finally { f.remove(); }
  }

  function setMeta(doc, title) {
    doc.setTitle(title); doc.setAuthor('Colleyville Chiropractic | CVC Spine'); doc.setCreator('CVC waiting room');
    doc.setProducer('CVC waiting room'); doc.setCreationDate(new Date());
  }

  /** Plan sheet image → one-page PDF. */
  async function planPdf(jpeg, title) {
    const doc = await root.PDFLib.PDFDocument.create();
    const img = await doc.embedJpg(jpeg);
    doc.addPage([612, 792]).drawImage(img, { x: 0, y: 0, width: 612, height: 792 });
    setMeta(doc, title);
    return doc.save();
  }

  async function fetchBytes(name) {
    const r = await fetch(new URL(name, BASE).href, { cache: 'no-cache' });
    if (!r.ok) throw new Error('Missing ' + name);
    return r.arrayBuffer();
  }

  /** Packet = plan sheet + What to Expect + program guide page 1, same language. Works in Node too (pass get + PDFLib). */
  async function packetPdf(planBytes, lang, title, get, PDFLib) {
    const L = PDFLib || root.PDFLib;
    get = get || fetchBytes;
    const out = await L.PDFDocument.create();
    for (const bytes of [planBytes, await get('what-to-expect-' + lang + '.pdf'), await get('guide-p1-' + lang + '.pdf')]) {
      const src = await L.PDFDocument.load(bytes);
      (await out.copyPages(src, src.getPageIndices())).forEach(p => out.addPage(p));
    }
    setMeta(out, title);
    return out.save();
  }

  /** Everything at once. Returns { lang, plan, packet } with PDF bytes. */
  async function build(d) {
    const lang = d.lang === 'es' ? 'es' : 'en';
    const doc = html(Object.assign({}, d, { lang }));
    await loadLibs();
    const who = [d.first, d.last].filter(Boolean).join(' ');
    const plan = await planPdf(await rasterize(doc), 'NeuroPath plan · ' + who);
    const packet = await packetPdf(plan, lang, 'NeuroPath packet · ' + who);
    return { lang, plan, packet };
  }

  function b64(bytes) {
    let s = '';
    const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  }

  const api = { TIERS, KITS, DEVICES, norm, price, money, devicesText, goal, html, build, packetPdf, b64, loadLibs };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NPPlan = api;
})(typeof window !== 'undefined' ? window : globalThis);
