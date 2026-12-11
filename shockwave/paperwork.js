/*
 * Shockwave program paperwork (Colleyville Chiropractic | CVC Spine)
 *
 * After a visit that includes shockwave (new exam, re-exam or a shockwave visit):
 *   1. recommendation: what we found (complaints, target areas, diagnoses, outcome scores),
 *      how many sessions we recommend and the package options.
 *   2. agreement: the package they chose, the price and how they pay, our terms, signature.
 *   3. care packet: session schedule (one every 5 days), what to do and avoid between sessions.
 * English or Spanish, in the clinic paperwork style (paperwork/core.js does pages, PDF and signing).
 *
 * Pricing (same as the public website): single session $149, 5-pack $550, 10-pack $990,
 * extra sessions past a pack $79 each (7 = 5-pack + 2, 12 = 10-pack + 2). Each visit includes an adjustment.
 * Shape mirrors neuropath/paperwork.js: words in the AG / REC / CARE tables, builders only arrange blocks.
 */
(function (root) {
  'use strict';
  const P = () => root.CVCPaper;

  const PRICES = { single: 149, packs: { 5: 550, 10: 990 }, extra: 79 };
  const OPTIONS = [5, 8, 10, 12];
  const EVERY = 5; // days between sessions
  /** What Dr. Rudy should confirm before relying on the paperwork. Shown in the waiting room. */
  const UNCONFIRMED = [
    'Refunds: the agreement refunds unused sessions at the package\'s per-session rate (e.g. $99 on a 10-pack). Change it in AG.refund if your rule is different.',
    'Pain relievers: the care packet says to skip Tylenol, ibuprofen, naproxen and aspirin for pain during the program, but to keep anything their doctor prescribed (like a daily aspirin).'
  ];

  const esc = s => P().esc(s);
  const money = n => P().money(n);
  const cents = n => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

  /** Price for n sessions: the biggest pack that fits, plus $79 for each session past it. */
  function price(n) {
    n = Math.max(1, Math.round(+n || 0));
    if (n >= 10) return PRICES.packs[10] + (n - 10) * PRICES.extra;
    if (n >= 5) return PRICES.packs[5] + (n - 5) * PRICES.extra;
    return n * PRICES.single;
  }
  function priceWords(n, lang) {
    const es = lang === 'es';
    if (n >= 10 || n >= 5) {
      const pk = n >= 10 ? 10 : 5, ex = n - pk;
      return (es ? 'Paquete de ' + pk + ' (' + money(PRICES.packs[pk]) + ')' : pk + '-pack (' + money(PRICES.packs[pk]) + ')') +
        (ex ? (es ? ' + ' + ex + ' sesión(es) extra a ' + money(PRICES.extra) : ' + ' + ex + ' extra session' + (ex > 1 ? 's' : '') + ' at ' + money(PRICES.extra)) : '');
    }
    return n + (es ? ' sesión(es) a ' : ' session(s) at ') + money(PRICES.single);
  }

  // ───────────────────────── words ─────────────────────────
  const REC = {
    en: {
      eyebrow: 'Shockwave therapy · Your recommendation', title: 'Your shockwave plan', sub: 'What we found, what we recommend, and your options.',
      patient: 'Patient', date: 'Exam date', doctor: 'Doctor',
      lead: f => f + ', thank you for letting us take a close look today. Here is what we found and the plan we recommend. Take your time, ask us anything, and keep this sheet.',
      foundH: 'What we found',
      rows: { cc: 'Your complaints', areas: 'Areas we treat', dx: 'Diagnoses', scores: 'Your scores today' },
      scoresNote: 'We repeat these scores during your plan so you can see your progress in numbers, not just how you feel.',
      recH: 'What we recommend',
      rec: (n, wk) => n + ' shockwave sessions, one every 5 days (about ' + wk + ' weeks).',
      recInc: 'Every session includes a chiropractic adjustment.',
      recEx: 'Your custom home exercise program is sent to you separately. It is part of the plan.',
      whyH: 'Why this plan',
      why: [
        'Shockwave sends sound pressure waves into the injured tissue. That starts your body\'s own repair process: new blood flow, tissue remodeling and calmer pain signals.',
        'That repair takes a few days to build, which is why sessions are spaced 5 days apart instead of back to back.',
        'Most people notice a change within the first few sessions, and the tissue keeps improving for weeks after the last one. Results vary from person to person.'
      ],
      optH: 'Your options',
      optCols: ['Sessions', 'How it\'s priced', 'Price', 'Per session'],
      recMark: 'Recommended',
      optNote: 'Insurance does not cover shockwave, so we offer packages to lower the cost. A single session is $149. Sessions past a package are $79 each.',
      next: 'Ready to start? The front desk will go over the agreement and schedule your sessions.'
    },
    es: {
      eyebrow: 'Terapia de ondas de choque · Su recomendación', title: 'Su plan de ondas de choque', sub: 'Lo que encontramos, lo que recomendamos y sus opciones.',
      patient: 'Paciente', date: 'Fecha del examen', doctor: 'Doctor',
      lead: f => f + ', gracias por dejarnos revisarle con calma hoy. Aquí está lo que encontramos y el plan que recomendamos. Tómese su tiempo, pregúntenos lo que quiera y guarde esta hoja.',
      foundH: 'Lo que encontramos',
      rows: { cc: 'Sus molestias', areas: 'Áreas que tratamos', dx: 'Diagnósticos', scores: 'Sus puntajes de hoy' },
      scoresNote: 'Repetimos estos puntajes durante su plan para que vea su progreso en números, no solo en cómo se siente.',
      recH: 'Lo que recomendamos',
      rec: (n, wk) => n + ' sesiones de ondas de choque, una cada 5 días (unas ' + wk + ' semanas).',
      recInc: 'Cada sesión incluye un ajuste quiropráctico.',
      recEx: 'Su programa de ejercicios personalizado para casa se le envía por separado. Es parte del plan.',
      whyH: 'Por qué este plan',
      why: [
        'Las ondas de choque mandan ondas de presión de sonido al tejido lastimado. Eso inicia el propio proceso de reparación de su cuerpo: más circulación, remodelación del tejido y señales de dolor más calmadas.',
        'Esa reparación tarda unos días en formarse, por eso las sesiones van separadas por 5 días y no seguidas.',
        'La mayoría nota un cambio en las primeras sesiones, y el tejido sigue mejorando semanas después de la última. Los resultados varían de persona a persona.'
      ],
      optH: 'Sus opciones',
      optCols: ['Sesiones', 'Cómo se calcula', 'Precio', 'Por sesión'],
      recMark: 'Recomendado',
      optNote: 'El seguro no cubre las ondas de choque, por eso ofrecemos paquetes para bajar el costo. Una sesión sola cuesta $149. Las sesiones después de un paquete cuestan $79 cada una.',
      next: '¿Listo para empezar? En recepción le explican el acuerdo y agendan sus sesiones.'
    }
  };

  const AG = {
    en: {
      eyebrow: 'Shockwave therapy · Package agreement', title: 'Program agreement', sub: 'The package you chose, how you pay for it, and our terms.',
      patient: 'Patient', date: 'Date', doctor: 'Doctor',
      lead: f => f + ', this agreement confirms the shockwave package you chose today. Please read it, ask us anything, and sign at the end. You get a copy, along with your care packet.',
      progH: 'Your package',
      rows: { prog: 'Package', areas: 'Areas treated', vis: 'Visits', fee: 'Package fee', pay: 'Payment' },
      prog: n => 'Shockwave therapy, ' + n + ' sessions',
      vis: n => n + ' sessions in our office, one every 5 days. Each includes a chiropractic adjustment.',
      pay: { pif: 'Paid in full at the start', carecredit: 'Financed through CareCredit', cherry: 'Financed through Cherry' },
      termsH: 'Our terms',
      t: [
        ['1. Payment', [
          'Your package fee is due before your first session in the package.',
          'If you finance, your loan is an agreement between you and the lender ({lender}), under the lender\'s own terms. Colleyville Chiropractic is not the lender, and your payments to the lender are not affected by anything in this agreement except as stated in Refunds.',
          'Insurance does not cover shockwave therapy. This is a cash service.']],
        ['2. Refunds', null],
        ['3. Your sessions', [
          'Sessions are one every 5 days. We schedule them with you at the front desk.',
          'Please give us at least 24 hours\' notice to reschedule. Sessions are for you only and cannot be transferred to another person.',
          'If we find at any visit that shockwave is not right for you anymore, we stop and refund the sessions you have not used.']],
        ['4. Results and your health', [
          'Shockwave supports your body\'s own healing. It is not a cure, everyone responds differently, and we cannot promise a specific result.',
          'Tell us right away about a pregnancy, a pacemaker or other implanted device, an active cancer, a bleeding disorder, a new blood thinner, a recent steroid or PRP injection, or any new or worsening symptom. Some of these mean we must wait or skip an area.',
          'After a PRP injection, we wait 2 weeks with clearance from the doctor who injected you, or 4 weeks without it.']]
      ],
      refund: d => [
        '<b>Sessions you have not used</b> are refundable at ' + cents(d.perSession) + ' per session (your package price divided by its sessions). Ask the front desk or write to us to request it.',
        'Sessions you have already received are not refundable.',
        'Refunds go back to the way you paid. If you financed, they go to your lender.'
      ],
      ackH: 'Your signature',
      ack: n => 'By signing, I confirm that I read this agreement, my questions were answered, I understand the refund terms, and I choose to start my ' + n + '-session shockwave package.',
      sigPt: 'Patient signature', name: 'Printed name', sigDate: 'Date', sigClinic: 'For Colleyville Chiropractic | CVC Spine',
      eAccepted: (who, when) => who + ' · accepted electronically ' + when,
      eSigned: when => 'Signed electronically ' + when,
      legal: 'Colleyville Chiropractic | CVC Spine is a business name of Highlux Health LLC. Questions about this agreement: (817) 420-7696.'
    },
    es: {
      eyebrow: 'Terapia de ondas de choque · Acuerdo del paquete', title: 'Acuerdo del programa', sub: 'El paquete que eligió, cómo lo paga y nuestros términos.',
      patient: 'Paciente', date: 'Fecha', doctor: 'Doctor',
      lead: f => f + ', este acuerdo confirma el paquete de ondas de choque que eligió hoy. Por favor léalo, pregúntenos lo que quiera y firme al final. Usted recibe una copia, junto con su paquete de cuidado.',
      progH: 'Su paquete',
      rows: { prog: 'Paquete', areas: 'Áreas tratadas', vis: 'Visitas', fee: 'Costo del paquete', pay: 'Pago' },
      prog: n => 'Terapia de ondas de choque, ' + n + ' sesiones',
      vis: n => n + ' sesiones en la clínica, una cada 5 días. Cada una incluye un ajuste quiropráctico.',
      pay: { pif: 'Pago completo al empezar', carecredit: 'Financiado con CareCredit', cherry: 'Financiado con Cherry' },
      termsH: 'Nuestros términos',
      t: [
        ['1. Pago', [
          'El costo de su paquete se paga antes de su primera sesión del paquete.',
          'Si financia, su préstamo es un acuerdo entre usted y la financiera ({lender}), bajo los términos de la financiera. Colleyville Chiropractic no es la financiera, y sus pagos a la financiera no cambian por este acuerdo, salvo lo que dice la sección de Reembolsos.',
          'El seguro no cubre la terapia de ondas de choque. Es un servicio en efectivo.']],
        ['2. Reembolsos', null],
        ['3. Sus sesiones', [
          'Las sesiones son una cada 5 días. Las agendamos con usted en recepción.',
          'Por favor avísenos con al menos 24 horas para cambiar una cita. Las sesiones son solo para usted y no se pueden pasar a otra persona.',
          'Si en alguna visita vemos que las ondas de choque ya no son adecuadas para usted, paramos y le reembolsamos las sesiones que no haya usado.']],
        ['4. Resultados y su salud', [
          'Las ondas de choque apoyan la curación natural de su cuerpo. No son una cura, cada persona responde diferente y no podemos prometer un resultado específico.',
          'Avísenos de inmediato si tiene un embarazo, un marcapasos u otro aparato implantado, un cáncer activo, un problema de sangrado, un anticoagulante nuevo, una inyección reciente de esteroide o PRP, o cualquier síntoma nuevo o que empeore. Algunos de estos significan que debemos esperar o evitar un área.',
          'Después de una inyección de PRP esperamos 2 semanas con el permiso del médico que la puso, o 4 semanas sin él.']]
      ],
      refund: d => [
        '<b>Las sesiones que no haya usado</b> se reembolsan a ' + cents(d.perSession) + ' por sesión (el precio de su paquete dividido entre sus sesiones). Pídalo en recepción o por escrito.',
        'Las sesiones que ya recibió no son reembolsables.',
        'Los reembolsos regresan a la forma en que pagó. Si financió, van a su financiera.'
      ],
      ackH: 'Su firma',
      ack: n => 'Al firmar, confirmo que leí este acuerdo, que contestaron mis preguntas, que entiendo los términos de reembolso y que elijo empezar mi paquete de ' + n + ' sesiones de ondas de choque.',
      sigPt: 'Firma del paciente', name: 'Nombre en letra de molde', sigDate: 'Fecha', sigClinic: 'Por Colleyville Chiropractic | CVC Spine',
      eAccepted: (who, when) => who + ' · aceptado electrónicamente ' + when,
      eSigned: when => 'Firmado electrónicamente ' + when,
      legal: 'Colleyville Chiropractic | CVC Spine es un nombre comercial de Highlux Health LLC. Preguntas sobre este acuerdo: (817) 420-7696.'
    }
  };

  const CARE = {
    en: {
      eyebrow: 'Shockwave therapy · Care packet', title: 'Your care packet', sub: 'Your session schedule and what to do between sessions.',
      patient: 'Patient', start: 'Start date', doctor: 'Your doctor',
      lead: f => f + ', welcome to your shockwave plan. Keep this packet handy. What you do between sessions matters as much as the sessions themselves.',
      schedH: 'Your session schedule',
      schedCols: ['Session', 'Date', 'What happens'],
      s1: 'First session and adjustment. We go over this packet.', sN: 'Shockwave session and adjustment', sMid: 'Shockwave, adjustment and a quick re-check of your scores', sLast: 'Last session. Re-check your scores and plan the next step.',
      schedNote: 'Dates are a guide, one session every 5 days. If one moves, keep the next one about 5 days after it.',
      doH: 'Between sessions, do',
      do: [
        'Expect soreness for 1 to 2 days after a session. That is the repair process starting.',
        'Stay active with gentle movement like walking. Motion helps the tissue heal.',
        'Do your custom home exercise program. We send it to you separately, and it is a big part of your results.',
        'Drink plenty of water the day of each session.',
        'For the first 48 hours after a session, skip hard workouts or heavy lifting that load the treated area.'
      ],
      avoidH: 'Avoid during your plan',
      avoid: [
        '<b>Pain relievers for soreness:</b> skip Tylenol (acetaminophen), ibuprofen (Advil, Motrin), naproxen (Aleve) and aspirin. Shockwave works by starting your body\'s own repair process, and these can work against it.',
        '<b>Keep taking anything your doctor prescribed</b>, including a daily aspirin or a blood thinner. Just make sure we know about it.',
        '<b>New injections</b> in a treated area (steroid or PRP): tell us before you get one. After PRP we wait 2 weeks with your injecting doctor\'s OK, or 4 weeks without it.'
      ],
      callH: 'Call us if you notice',
      call: [
        'Bruising or swelling that keeps growing after 2 days.',
        'Numbness, tingling or weakness that is new and does not go away.',
        'Pain that is much worse 48 hours after a session than before it.',
        'Skin that breaks open, blisters or looks infected where we treated.'
      ],
      okH: 'Normal, nothing to worry about',
      ok: [
        'Redness or warmth right after a session that fades within a day.',
        'Soreness or a dull ache for 1 to 2 days.',
        'Some small bruising, mainly in sensitive areas.',
        'Good days and bad days. We judge progress over weeks, not one session.'
      ],
      contact: 'Questions? Call or text us at (817) 420-7696. We\'re glad you\'re here.',
      sign: 'Dr. Rudy',
      note: 'Shockwave therapy supports your body\'s own healing and does not replace your medical doctor.'
    },
    es: {
      eyebrow: 'Terapia de ondas de choque · Paquete de cuidado', title: 'Su paquete de cuidado', sub: 'Su calendario de sesiones y qué hacer entre sesiones.',
      patient: 'Paciente', start: 'Fecha de inicio', doctor: 'Su doctor',
      lead: f => f + ', le damos la bienvenida a su plan de ondas de choque. Tenga este paquete a la mano. Lo que hace entre sesiones importa tanto como las sesiones.',
      schedH: 'Su calendario de sesiones',
      schedCols: ['Sesión', 'Fecha', 'Qué pasa'],
      s1: 'Primera sesión y ajuste. Repasamos este paquete.', sN: 'Sesión de ondas de choque y ajuste', sMid: 'Ondas de choque, ajuste y una revisión rápida de sus puntajes', sLast: 'Última sesión. Revisamos sus puntajes y planeamos el siguiente paso.',
      schedNote: 'Las fechas son una guía, una sesión cada 5 días. Si una cambia, ponga la siguiente unos 5 días después.',
      doH: 'Entre sesiones, haga esto',
      do: [
        'Es normal sentir dolor muscular 1 a 2 días después de una sesión. Es el proceso de reparación empezando.',
        'Manténgase activo con movimiento suave, como caminar. El movimiento ayuda a sanar el tejido.',
        'Haga su programa de ejercicios personalizado para casa. Se lo enviamos por separado y es una gran parte de sus resultados.',
        'Tome bastante agua el día de cada sesión.',
        'Las primeras 48 horas después de una sesión, evite ejercicio fuerte o cargar peso con el área tratada.'
      ],
      avoidH: 'Evite durante su plan',
      avoid: [
        '<b>Medicinas para el dolor muscular:</b> no tome Tylenol (acetaminofén), ibuprofeno (Advil, Motrin), naproxeno (Aleve) ni aspirina. Las ondas de choque funcionan iniciando el proceso de reparación de su cuerpo, y estas medicinas pueden ir en contra.',
        '<b>Siga tomando lo que su médico le recetó</b>, incluida una aspirina diaria o un anticoagulante. Solo asegúrese de que lo sepamos.',
        '<b>Inyecciones nuevas</b> en un área tratada (esteroide o PRP): avísenos antes. Después de PRP esperamos 2 semanas con el permiso de su médico, o 4 semanas sin él.'
      ],
      callH: 'Llámenos si nota',
      call: [
        'Un moretón o hinchazón que sigue creciendo después de 2 días.',
        'Adormecimiento, hormigueo o debilidad nuevos que no se quitan.',
        'Dolor mucho peor 48 horas después de una sesión que antes de ella.',
        'Piel abierta, ampollas o señales de infección donde tratamos.'
      ],
      okH: 'Normal, no se preocupe',
      ok: [
        'Enrojecimiento o calor justo después de la sesión que se quita en un día.',
        'Dolor muscular o molestia sorda por 1 a 2 días.',
        'Algún moretón pequeño, sobre todo en áreas sensibles.',
        'Días buenos y días malos. Medimos el progreso en semanas, no en una sesión.'
      ],
      contact: '¿Preguntas? Llámenos o mándenos un texto al (817) 420-7696. Nos da gusto tenerle aquí.',
      sign: 'Dr. Rudy',
      note: 'La terapia de ondas de choque apoya la curación natural de su cuerpo y no reemplaza a su médico.'
    }
  };

  // ───────────────────────── data ─────────────────────────
  const PAYS = [['pif', 'Paid in full'], ['carecredit', 'Financing: CareCredit'], ['cherry', 'Financing: Cherry']];

  /**
   * Everything the three documents need.
   * o = { lang, first, last, date (today), examDate, start, sessions, recommend, pay, areas:[text], complaints:[text], dx:[{code,desc}], scores:[[name, display]], clinician }
   */
  function data(o) {
    const n = Math.round(+o.sessions || 0);
    if (!(n >= 1 && n <= 30)) throw new Error('Pick how many sessions.');
    const fee = price(n), pay = PAYS.some(p => p[0] === o.pay) ? o.pay : 'pif';
    const clean = a => (a || []).map(x => String(x || '').trim()).filter(Boolean);
    return {
      program: 'sw', lang: o.lang === 'es' ? 'es' : 'en', first: String(o.first || '').trim(), last: String(o.last || '').trim(),
      date: o.date || '', examDate: o.examDate || o.date || '', start: o.start || '', sessions: n, recommend: Math.round(+o.recommend || n), pay, fee,
      perSession: Math.round(fee / n * 100) / 100,
      areas: clean(o.areas), complaints: clean(o.complaints),
      dx: (o.dx || []).filter(x => x && x.code).map(x => ({ code: String(x.code), desc: String(x.desc || '') })),
      scores: (o.scores || []).filter(x => x && x[0] && x[1]),
      clinician: o.clinician || 'Jonathan Urrutia, DC'
    };
  }

  const fullName = d => [d.first, d.last].filter(Boolean).join(' ');
  const list = (a, tag) => '<' + (tag || 'ul') + '>' + a.map(x => '<li>' + x + '</li>').join('') + '</' + (tag || 'ul') + '>';
  const escList = a => a.map(esc);
  const weeks = n => Math.max(1, Math.round(((n - 1) * EVERY + 1) / 7));
  const kv = rows => '<table class="kv">' + rows.map(r => '<tr><td class="k">' + esc(r[0]) + '</td><td>' + r[1] + '</td></tr>').join('') + '</table>';
  const dash = '—';

  // ───────────────────────── recommendation ─────────────────────────
  function recHtml(d) {
    const lang = d.lang, t = REC[lang], C = P(), blocks = [];
    blocks.push('<p class="lead">' + esc(t.lead(d.first || fullName(d))) + '</p>');
    blocks.push('<h2>' + esc(t.foundH) + '</h2>' + kv([
      [t.rows.cc, esc(d.complaints.join(', ') || dash)],
      [t.rows.areas, esc(d.areas.join(', ') || dash)],
      [t.rows.dx, d.dx.length ? d.dx.map(x => '<b>' + esc(x.code) + '</b> ' + esc(x.desc)).join('<br>') : dash],
      [t.rows.scores, d.scores.length ? d.scores.map(s => '<b>' + esc(s[0]) + ':</b> ' + esc(s[1])).join('<br>') + '<div class="small">' + esc(t.scoresNote) + '</div>' : dash]
    ]));
    blocks.push('<h2>' + esc(t.recH) + '</h2><div class="box sage"><p style="margin:0;font-size:14px;color:var(--sage-dk)"><b>' + esc(t.rec(d.recommend, weeks(d.recommend))) + '</b></p>' +
      '<p style="margin:4px 0 0;font-size:12.5px">' + esc(t.recInc) + ' ' + esc(t.recEx) + '</p></div>');
    blocks.push('<h2>' + esc(t.whyH) + '</h2>' + list(escList(t.why)));
    const opts = OPTIONS.indexOf(d.recommend) < 0 ? OPTIONS.concat(d.recommend).sort((a, b) => a - b) : OPTIONS;
    blocks.push('<h2>' + esc(t.optH) + '</h2><table class="grid"><thead><tr>' + t.optCols.map(x => '<th>' + esc(x) + '</th>').join('') + '</tr></thead><tbody>' +
      opts.map(n => '<tr' + (n === d.recommend ? ' style="background:var(--sage-xl)"' : '') + '><td><b>' + n + '</b>' + (n === d.recommend ? ' <span style="color:var(--gold-dk);font-weight:600">· ' + esc(t.recMark) + '</span>' : '') + '</td><td>' + esc(priceWords(n, lang)) + '</td><td><b>' + money(price(n)) + '</b></td><td>' + cents(Math.round(price(n) / n * 100) / 100) + '</td></tr>').join('') +
      '</tbody></table><p class="small" style="margin-top:4px">' + esc(t.optNote) + '</p>');
    blocks.push('<p style="margin-top:10px;font-size:13px;color:var(--sage-dk)"><b>' + esc(t.next) + '</b></p>');
    return C.docHtml({ lang, eyebrow: t.eyebrow, title: t.title, sub: t.sub,
      meta: [[t.patient, fullName(d)], [t.date, C.fmtDate(d.examDate, lang)], [t.doctor, 'Dr. Rudy (' + d.clinician + ')']], blocks });
  }

  // ───────────────────────── agreement ─────────────────────────
  /** s = signing state { sig, printed, signedAt, clinic, clinicAt }; none = blank lines to sign on paper. */
  function agreementHtml(d, s) {
    const lang = d.lang, t = AG[lang], C = P();
    s = s || {};
    const lender = d.pay === 'cherry' ? 'Cherry' : 'CareCredit';
    const blocks = [];
    blocks.push('<p class="lead">' + esc(t.lead(d.first || fullName(d))) + '</p>');
    blocks.push('<h2>' + esc(t.progH) + '</h2><table class="kv">' +
      [[t.rows.prog, esc(t.prog(d.sessions)) + '<div class="small">' + esc(priceWords(d.sessions, lang)) + '</div>'], [t.rows.areas, esc(d.areas.join(', ') || dash)],
        [t.rows.vis, esc(t.vis(d.sessions))], [t.rows.pay, esc(t.pay[d.pay])]]
        .map(r => '<tr><td class="k">' + esc(r[0]) + '</td><td>' + r[1] + '</td></tr>').join('') +
      '<tr><td class="k">' + esc(t.rows.fee) + '</td><td class="amt">' + money(d.fee) + '</td></tr></table>');
    blocks.push('<h2>' + esc(t.termsH) + '</h2>');
    t.t.forEach((sec, i) => {
      const items = i === 1 ? t.refund(d) : sec[1].filter(x => d.pay !== 'pif' || x.indexOf('{lender}') < 0).map(x => esc(x.replace('{lender}', lender)));
      blocks.push('<div class="term"><h3>' + esc(sec[0]) + '</h3>' + list(items) + '</div>');
    });
    const sigImg = s.sig ? '<img src="' + esc(s.sig) + '" alt="">' : '';
    const clinic = s.clinic ? '<span class="typed">' + esc(s.clinic) + '</span>' : '';
    blocks.push('<div class="box sage"><h3>' + esc(t.ackH) + '</h3><p style="font-size:12.5px;margin:0">' + esc(t.ack(d.sessions)) + '</p>' +
      '<div class="sigs"><div><div class="sigline">' + sigImg + '</div><div class="siglbl">' + esc(t.sigPt) + (s.sig && s.signedAt ? ' · ' + esc(t.eSigned(s.signedAt)) : '') + '</div></div>' +
      '<div><div class="sigline">' + clinic + '</div><div class="siglbl">' + esc(t.sigClinic) + (s.clinic && s.clinicAt ? ' · ' + esc(t.eAccepted('', s.clinicAt).replace(/^ · /, '')) : '') + '</div></div></div>' +
      '<div class="sigrow"><div><div class="val">' + esc(s.sig ? (s.printed || fullName(d)) : '') + '</div><div class="siglbl">' + esc(t.name) + '</div></div>' +
      '<div><div class="val">' + esc(s.sig ? C.fmtDate(d.date, lang) : '') + '</div><div class="siglbl">' + esc(t.sigDate) + '</div></div></div></div>');
    blocks.push('<p class="small" style="margin-top:6px">' + esc(t.legal) + '</p>');
    return C.docHtml({ lang, eyebrow: t.eyebrow, title: t.title, sub: t.sub,
      meta: [[t.patient, fullName(d)], [t.date, C.fmtDate(d.date, lang)], [t.doctor, 'Dr. Rudy (' + d.clinician + ')']], blocks });
  }

  // ───────────────────────── care packet ─────────────────────────
  function careHtml(d) {
    const lang = d.lang, t = CARE[lang], C = P(), n = d.sessions, blocks = [];
    blocks.push('<p class="lead">' + esc(t.lead(d.first || fullName(d))) + '</p>');
    const mid = n >= 6 ? Math.ceil(n / 2) : 0, rows = [];
    for (let i = 1; i <= n; i++) rows.push([i, d.start ? C.addDays(d.start, (i - 1) * EVERY) : '', i === 1 ? t.s1 : i === n ? t.sLast : i === mid ? t.sMid : t.sN]);
    blocks.push('<h2>' + esc(t.schedH) + '</h2><table class="grid"><thead><tr>' + t.schedCols.map(x => '<th>' + esc(x) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map(r => '<tr><td class="c" style="width:12%"><b>' + r[0] + '</b></td><td style="width:18%">' + (r[1] ? esc(C.fmtShort(r[1], lang)) : '') + '</td><td>' + esc(r[2]) + '</td></tr>').join('') +
      '</tbody></table><p class="small" style="margin-top:4px">' + esc(t.schedNote) + '</p>');
    blocks.push('<h2>' + esc(t.doH) + '</h2>' + list(escList(t.do)));
    blocks.push('<h2>' + esc(t.avoidH) + '</h2><div class="box gold">' + list(t.avoid.map(x => x.replace(/<(?!\/?b>)/g, '&lt;'))) + '</div>');
    blocks.push('<div class="two"><div><h2>' + esc(t.callH) + '</h2>' + list(escList(t.call)) + '</div><div><h2>' + esc(t.okH) + '</h2>' + list(escList(t.ok)) + '</div></div>');
    blocks.push('<div class="box sage" style="margin-top:8px"><p style="margin:0;font-size:13px">' + esc(t.contact) + '</p><p style="margin:4px 0 0;font-family:\'DM Serif Display\',Georgia,serif;font-size:18px;color:var(--sage-dk)">' + esc(t.sign) + '</p></div>' +
      '<p class="small" style="margin-top:6px">' + esc(t.note) + '</p>');
    return C.docHtml({ lang, eyebrow: t.eyebrow, title: t.title, sub: t.sub,
      meta: [[t.patient, fullName(d)], [t.start, d.start ? C.fmtDate(d.start, lang) : ''], [t.doctor, 'Dr. Rudy']], blocks });
  }

  // ───────────────────────── PDFs (browser) ─────────────────────────
  const es = d => d.lang === 'es';
  const recPdf = d => P().pdf(recHtml(d), (es(d) ? 'Plan de ondas de choque · ' : 'Shockwave plan · ') + fullName(d));
  const agreementPdf = (d, s) => P().pdf(agreementHtml(d, s), (es(d) ? 'Acuerdo de ondas de choque · ' : 'Shockwave agreement · ') + fullName(d));
  const carePdf = d => P().pdf(careHtml(d), (es(d) ? 'Paquete de cuidado · ' : 'Shockwave care packet · ') + fullName(d));
  /** Printable set: recommendation + blank agreement + care packet, one PDF. */
  async function printSet(d) {
    const parts = [await recPdf(d), await agreementPdf(d), await carePdf(d)];
    return P().merge(parts, 'Shockwave plan, agreement + care packet · ' + fullName(d));
  }

  const api = { PRICES, OPTIONS, EVERY, UNCONFIRMED, PAYS, price, priceWords, data, recHtml, agreementHtml, careHtml, recPdf, agreementPdf, carePdf, printSet };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SWPaper = api;
})(typeof window !== 'undefined' ? window : globalThis);
