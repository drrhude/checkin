/*
 * NeuroPath program agreement + take-home care packet (Colleyville Chiropractic | CVC Spine)
 *
 * After the exam (plan.js builds the recommendation packet) and the patient says yes:
 *   1. agreement: the program they chose, the price and how they pay, the refund terms, and a
 *      signature block. Signed on the iPad (signature drawn on screen and photographed into the PDF)
 *      or printed blank to sign on paper.
 *   2. care packet: their daily routine, how to use each home device, the nutrition kit, the
 *      visit schedule, foot care, and what to call about.
 * Both in English or Spanish, in the clinic paperwork style (paperwork/core.js does the pages).
 *
 * To add another program (chiro, shockwave, weight loss): copy this file's shape. Words live in
 * the AG / CARE tables, the builders only arrange blocks, and core.js handles pages, PDF and signing.
 *
 * Device steps come from the manufacturers' manuals:
 *  - ReBuilder 2407 user manual: 30 min twice a day, 6 to 8 h apart; a third daily session only
 *    with care, starting at 15 min.
 *  - Anodyne Model 300 home systems manual (Rev O, p.14): one 30-min session daily or every other day;
 *    up to four 30-min sessions per leg/foot a day by symptom severity, 3 to 4 h apart.
 *  - TheraRay (theraray.org): 30 to 60 seconds per treatment area; no times-a-day guidance found.
 * Nutrition kits come with their own instructions, so the packet points patients to those.
 * Where a guide leaves the choice to the clinician (sessions a day), the packet prints a blank for
 * Dr. Rudy to fill in, or uses the value set in CARE_DEFAULTS below. UNCONFIRMED lists what needs his check.
 *
 * Prices are not in this file (the site is public): the waiting room passes them in from NP_PRICES.
 */
(function (root) {
  'use strict';
  const P = () => root.CVCPaper, N = () => root.NPPlan;

  /** Device numbers the manuals don't give publicly. Fill these in once confirmed (null prints a blank line to write in). */
  const CARE_DEFAULTS = {
    anodyneMin: 30,          // Anodyne manuals: auto-off at 30 min; never more than 30 min on one area
    anodyneTimes: null,      // sessions a day: Model 300 manual allows 1 (daily) up to 4, 3-4 h apart; clinician picks
    theraTimes: null         // TheraRay sessions a day: no public guidance; clinician picks
  };
  /** What Dr. Rudy should confirm before relying on the care packet. Shown in the waiting room. */
  const UNCONFIRMED = [
    'Anodyne: sessions a day. The Model 300 home manual says once a day or every other day, and up to 4 sessions of 30 minutes a day by symptom severity, 3 to 4 hours apart. Three a day fits.',
    'ReBuilder: the packet says twice a day. Its manual does not generally suggest more than two; a third session starts at 15 minutes.',
    'TheraRay: sessions a day and its own safety notes. Its site gives 30 to 60 seconds per area and nothing on how often; the steps borrow the Anodyne light-pad cautions.'
  ];

  const esc = s => P().esc(s);
  const money = n => P().money(n);
  const cents = n => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

  // ───────────────────────── words ─────────────────────────
  const AG = {
    en: {
      eyebrow: t => 'NeuroPath · ' + t + ' program', title: 'Program agreement', sub: 'The program you chose, how you pay for it, and our terms.',
      patient: 'Patient', date: 'Date', doctor: 'Doctor',
      lead: f => f + ', this agreement confirms the NeuroPath program you chose today. Please read it, ask us anything, and sign at the end. You get a copy, along with your care packet.',
      progH: 'Your program',
      rows: { prog: 'Program', dev: 'Home devices', kit: 'Nutrition kit', vis: 'Office visits', fee: 'Program fee', pay: 'Payment' },
      prog: t => 'NeuroPath ' + t,
      kit: k => k + ' nutrition kit, 3-month supply',
      visProg: t => '12 weekly visits in our office, included' + (t === 'Complete' ? ' (vibration, compression, red light and shockwave)' : ' (vibration, compression and red light)'),
      visIns: 'Weekly visits billed to your health insurance under your plan. They are not part of the program fee.',
      visNone: 'No weekly visits. We re-test you at week 12.',
      pay: { pif: 'Paid in full at the start (5% paid-in-full discount applied)', carecredit: 'Financed through CareCredit', cherry: 'Financed through Cherry' },
      feeNote: { pif: f => 'Program price ' + f + ', less 5% for paying in full.', fin: '' },
      termsH: 'Our terms',
      t: [
        ['1. Payment', [
          'Your program fee is due before we order or hand you your devices and nutrition kit.',
          'If you finance, your loan is an agreement between you and the lender ({lender}), under the lender\'s own terms. Colleyville Chiropractic is not the lender, and your payments to the lender are not affected by anything in this agreement except as stated in Refunds.']],
        ['2. Refunds', null],
        ['3. Your home devices', [
          'Your devices are yours to keep once we hand them to you. Each one comes with the manufacturer\'s warranty, and we will help you with a warranty claim.',
          'Use them only as shown in your care packet and by our team, and only on yourself.']],
        ['4. Your visits', null],
        ['5. Results and your health', [
          'NeuroPath supports nerve health. It is not a cure, everyone responds differently, and we cannot promise a specific result. That is why we measure your progress on Day 1 and at week 12.',
          'NeuroPath does not replace your medical doctor. Keep taking your prescribed medications and keep managing your blood sugar as your doctor directs.',
          'Tell us right away if you have, or later get, a pacemaker or other implanted electrical device, a pregnancy, an active cancer, a skin wound where a device goes, or any new or worsening symptom.']]
      ],
      refund: (d) => [
        '<b>Nutrition kits</b> are non-refundable once dispensed (handed or shipped to you).',
        '<b>Home devices</b> are non-refundable once dispensed. We may, at our sole discretion, refund a device returned unused, undamaged and in its original packaging if it can be used for another patient.',
        d.plan.visits === 'program'
          ? '<b>Office visits</b> you have not used are refundable at ' + cents(d.refundVisit) + ' per visit. Ask the front desk or write to us to request it.'
          : d.plan.visits === 'insurance' ? '<b>Office visits</b> are billed to your insurance and are not part of the program fee.' : '<b>Office visits</b> are not part of this program.',
        'Refunds go back to the way you paid. If you financed, they go to your lender.'
      ],
      visits: (d) => d.plan.visits === 'program' ? [
        'Your 12 program visits are once a week for the first 12 weeks. We schedule them with you at the front desk.',
        'Please give us at least 24 hours\' notice to reschedule. Program visits are for you only and cannot be transferred to another person.',
        'NeuroPath visits are for patients with a neuropathy diagnosis from your exam.'
      ] : d.plan.visits === 'insurance' ? [
        'Your weekly visits are scheduled with the front desk and billed to your health insurance, under the terms of your plan.',
        'Please give us at least 24 hours\' notice to reschedule.'
      ] : [
        'Your program is a home program. We see you on Day 1 to start, and at week 12 to repeat your tests and plan the next step.'
      ],
      ackH: 'Your signature',
      ack: t => 'By signing, I confirm that I read this agreement, my questions were answered, I understand the refund terms, and I choose to start the NeuroPath ' + t + ' program.',
      sigPt: 'Patient signature', name: 'Printed name', sigDate: 'Date', sigClinic: 'For Colleyville Chiropractic | CVC Spine',
      eAccepted: (who, when) => who + ' · accepted electronically ' + when,
      eSigned: when => 'Signed electronically on the clinic iPad ' + when,
      legal: 'Colleyville Chiropractic | CVC Spine is a business name of Highlux Health LLC. Questions about this agreement: (817) 420-7696.'
    },
    es: {
      eyebrow: t => 'NeuroPath · Programa ' + t, title: 'Acuerdo del programa', sub: 'El programa que eligió, cómo lo paga y nuestros términos.',
      patient: 'Paciente', date: 'Fecha', doctor: 'Doctor',
      lead: f => f + ', este acuerdo confirma el programa NeuroPath que eligió hoy. Por favor léalo, pregúntenos lo que quiera y firme al final. Usted recibe una copia, junto con su paquete de cuidado.',
      progH: 'Su programa',
      rows: { prog: 'Programa', dev: 'Equipos para casa', kit: 'Kit de nutrición', vis: 'Visitas en la clínica', fee: 'Costo del programa', pay: 'Pago' },
      prog: t => 'NeuroPath ' + t,
      kit: k => 'Kit de nutrición ' + k + ', para 3 meses',
      visProg: t => '12 visitas semanales en la clínica, incluidas' + (t === 'Complete' ? ' (vibración, compresión, luz roja y ondas de choque)' : ' (vibración, compresión y luz roja)'),
      visIns: 'Visitas semanales facturadas a su seguro médico según su plan. No forman parte del costo del programa.',
      visNone: 'Sin visitas semanales. Repetimos sus pruebas en la semana 12.',
      pay: { pif: 'Pago completo al empezar (con 5% de descuento por pago completo)', carecredit: 'Financiado con CareCredit', cherry: 'Financiado con Cherry' },
      feeNote: { pif: f => 'Precio del programa ' + f + ', menos 5% por pago completo.', fin: '' },
      termsH: 'Nuestros términos',
      t: [
        ['1. Pago', [
          'El costo de su programa se paga antes de que pidamos o le entreguemos sus equipos y su kit de nutrición.',
          'Si financia, su préstamo es un acuerdo entre usted y la financiera ({lender}), bajo los términos de la financiera. Colleyville Chiropractic no es la financiera, y sus pagos a la financiera no cambian por este acuerdo, salvo lo que dice la sección de Reembolsos.']],
        ['2. Reembolsos', null],
        ['3. Sus equipos para casa', [
          'Sus equipos son suyos desde que se los entregamos. Cada uno tiene la garantía del fabricante, y le ayudamos con cualquier reclamo de garantía.',
          'Úselos solo como indica su paquete de cuidado y nuestro equipo, y solo en usted.']],
        ['4. Sus visitas', null],
        ['5. Resultados y su salud', [
          'NeuroPath apoya la salud de los nervios. No es una cura, cada persona responde diferente y no podemos prometer un resultado específico. Por eso medimos su progreso el Día 1 y en la semana 12.',
          'NeuroPath no reemplaza a su médico. Siga tomando sus medicamentos recetados y siga controlando su azúcar como le indica su médico.',
          'Avísenos de inmediato si tiene, o llega a tener, un marcapasos u otro aparato eléctrico implantado, un embarazo, un cáncer activo, una herida en la piel donde va un equipo, o cualquier síntoma nuevo o que empeore.']]
      ],
      refund: (d) => [
        '<b>Los kits de nutrición</b> no son reembolsables una vez entregados (en sus manos o enviados a usted).',
        '<b>Los equipos para casa</b> no son reembolsables una vez entregados. A nuestra sola discreción, podemos reembolsar un equipo devuelto sin usar, sin daño y en su empaque original si se puede usar para otro paciente.',
        d.plan.visits === 'program'
          ? '<b>Las visitas</b> que no haya usado se reembolsan a ' + cents(d.refundVisit) + ' por visita. Pídalo en recepción o por escrito.'
          : d.plan.visits === 'insurance' ? '<b>Las visitas</b> se facturan a su seguro y no forman parte del costo del programa.' : '<b>Las visitas</b> no forman parte de este programa.',
        'Los reembolsos regresan a la forma en que pagó. Si financió, van a su financiera.'
      ],
      visits: (d) => d.plan.visits === 'program' ? [
        'Sus 12 visitas del programa son una vez por semana durante las primeras 12 semanas. Las agendamos con usted en recepción.',
        'Por favor avísenos con al menos 24 horas para cambiar una cita. Las visitas del programa son solo para usted y no se pueden pasar a otra persona.',
        'Las visitas de NeuroPath son para pacientes con un diagnóstico de neuropatía en su examen.'
      ] : d.plan.visits === 'insurance' ? [
        'Sus visitas semanales se agendan en recepción y se facturan a su seguro médico, según los términos de su plan.',
        'Por favor avísenos con al menos 24 horas para cambiar una cita.'
      ] : [
        'Su programa es un programa en casa. Lo vemos el Día 1 para empezar y en la semana 12 para repetir sus pruebas y planear el siguiente paso.'
      ],
      ackH: 'Su firma',
      ack: t => 'Al firmar, confirmo que leí este acuerdo, que contestaron mis preguntas, que entiendo los términos de reembolso y que elijo empezar el programa NeuroPath ' + t + '.',
      sigPt: 'Firma del paciente', name: 'Nombre en letra de molde', sigDate: 'Fecha', sigClinic: 'Por Colleyville Chiropractic | CVC Spine',
      eAccepted: (who, when) => who + ' · aceptado electrónicamente ' + when,
      eSigned: when => 'Firmado electrónicamente en el iPad de la clínica ' + when,
      legal: 'Colleyville Chiropractic | CVC Spine es un nombre comercial de Highlux Health LLC. Preguntas sobre este acuerdo: (817) 420-7696.'
    }
  };

  const CARE = {
    en: {
      eyebrow: t => 'NeuroPath · ' + t + ' program', title: 'Your care packet', sub: 'How to do your program at home, day by day.',
      patient: 'Patient', start: 'Start date', doctor: 'Your doctor',
      lead: f => f + ', welcome to NeuroPath. Keep this packet where you\'ll see it every day, like next to your devices. The more consistent you are, the better we can measure what\'s working.',
      glanceH: 'Your program at a glance',
      dayH: 'Your daily routine',
      dayCols: ['When', 'What to do', 'How long'],
      am: 'Morning', pm: 'Evening', any: 'Once a day', daily: 'Every day',
      rbDo: 'ReBuilder 2407 on your feet', rbHow: '30 min, twice a day, 6 to 8 hours apart',
      anDo: n => (n > 1 ? 'Anodyne light pads' : 'Anodyne light pads') + ' on your feet and calves', thDo: 'TheraRay light',
      lightHow: (min, times) => blank(min) + ' min per area, ' + blank(times) + ' time(s) a day',
      thHow: times => '30 to 60 sec per area, ' + blank(times) + ' time(s) a day',
      kitDo: 'Nutrition kit', kitHow: 'Follow the instructions that come with your kit',
      feetDo: 'Check your feet', feetHow: '2 minutes, every day',
      visH: 'Your visit schedule',
      visCols: ['Week', 'Date', 'What happens'],
      vis: { d1: 'Start: devices, kit and training. Day 1 measurements.', wk: t => t === 'Complete' ? 'NeuroPath visit with shockwave' : 'NeuroPath visit', ins: 'Weekly visit (billed to insurance)', w12: 'Re-test your measurements and plan the next step. Kit refill talk.' },
      visNone: 'Your program is done at home. We see you on Day 1 and at week 12 to repeat your tests.',
      rbH: 'How to use your ReBuilder 2407', rbK: 'Nerve re-education',
      rb: [
        'Wipe the balls of your feet with rubbing alcohol so the pads stick (no lotion before a session).',
        'Plug the lead wire into the unit and push the probes all the way into 2 pads. Place one pad on the ball of each foot.',
        'First 2 to 3 days: use intensity 1, just enough to barely notice the pulses.',
        'After that: turn it up until you feel a fairly strong tingle and a little calf muscle movement, then turn it back down until it is gentle enough that you could fall asleep. Comfort decides the level, not the number.',
        'Do 30 minutes, twice a day, with 6 to 8 hours between sessions. The unit turns itself off after about 30 minutes.',
        'Turn the intensity knob all the way off after each session. Store the pads on their plastic sheet in a cool, dry place.',
        'It runs on a 9-volt battery that lasts about 30 days. Give it about 30 days to judge how it\'s working.'
      ],
      rbSafe: 'Never place the pads on your neck. If your symptoms flare, take a day or two off, then restart at a lower intensity.',
      anH: 'How to use your Anodyne light pads', thH: 'How to use your TheraRay light', lightK: 'Photobiomodulation',
      an: [
        'Sit down with bare feet (no socks). Slide your forefoot into the sandal and rest your heel on the foot pad. Strap the calf pad to the back of your calf, snug but not tight.',
        'Turn the unit on. A session runs 30 minutes and the unit turns itself off. Never treat one area for more than 30 minutes.',
        'If you use it more than once a day, wait 3 to 4 hours between sessions on the same leg.',
        'Lift the pads every 10 minutes to look at your skin. A light pink color that fades is normal.',
        'Do not stand on the pads or press hard on them, and do not fall asleep during a session.',
        'Do not use the pads over pain patches or heat rubs (like Bengay or Icy Hot), over an active cancer, near the womb during pregnancy, or over skin that is broken or very sensitive.',
        'Wipe the pads with a damp cloth only. Never soak them in water.'
      ],
      th: [
        'Use your TheraRay exactly as we show you at your first appointment.',
        'Sessions: 30 to 60 seconds per area, ____ times a day (Dr. Rudy fills this in).',
        'Check your skin during and after each session. A light pink color that fades is normal.',
        'Do not use it over pain patches or heat rubs, over an active cancer, near the womb during pregnancy, or over broken skin, and do not fall asleep during a session.'
      ],
      lightStop: 'Stop and call us if the pads feel too hot, or if your skin stays red like a sunburn for more than 8 hours.',
      thStop: 'Stop and call us if the light feels too hot, or if your skin stays red like a sunburn for more than 8 hours.',
      kitH: 'Your nutrition kit',
      kitP: k => 'Your ' + k + ' kit is a 3-month supply of targeted nutritional support. It comes with its own instructions. Follow them, and take each product exactly as its label says.',
      kitTip: 'Bring every bottle to your week 12 visit so we can plan your refill.',
      feetH: 'Daily foot care',
      feet: [
        'Look at the tops, bottoms and between the toes every day. Use a mirror or ask for help if you need to.',
        'Wash and dry your feet well, especially between the toes. Moisturize the tops and bottoms, not between the toes.',
        'Wear socks and shoes that fit. Don\'t walk barefoot, even at home.',
        'Test bath water with your elbow, not your feet. No heating pads on your feet.'
      ],
      callH: 'Call us if you notice',
      call: [
        'A sore, blister or cut on your foot that isn\'t healing.',
        'A foot that is red, hot or swollen.',
        'Skin that stays red more than 8 hours after a light session, or any burn.',
        'Symptoms that get worse and stay worse for more than 2 days.',
        'New weakness, or a fall.'
      ],
      okH: 'Normal, nothing to worry about',
      ok: [
        'Tingling during a ReBuilder session, and a small twitch in your calf when you first turn it up.',
        'Light pink skin after a light session that fades.',
        'Good days and bad days. Nerve changes are gradual, so we judge progress over weeks, not days.',
        'Feeling more aware of your feet as you pay attention to them.'
      ],
      erH: 'Go to the ER or call 911 for',
      er: 'Sudden weakness, loss of bladder or bowel control, or a foot infection with fever.',
      contact: 'Questions? Call or text us at (817) 420-7696. We\'re glad you\'re here.',
      sign: 'Dr. Rudy',
      note: 'NeuroPath supports nerve health and does not replace your medical doctor. Keep taking prescribed medications and managing your blood sugar as directed. Device steps follow the manufacturers\' guides.'
    },
    es: {
      eyebrow: t => 'NeuroPath · Programa ' + t, title: 'Su paquete de cuidado', sub: 'Cómo hacer su programa en casa, día por día.',
      patient: 'Paciente', start: 'Fecha de inicio', doctor: 'Su doctor',
      lead: f => f + ', le damos la bienvenida a NeuroPath. Guarde este paquete donde lo vea todos los días, por ejemplo junto a sus equipos. Entre más constante sea, mejor podemos medir lo que está funcionando.',
      glanceH: 'Su programa en resumen',
      dayH: 'Su rutina diaria',
      dayCols: ['Cuándo', 'Qué hacer', 'Cuánto tiempo'],
      am: 'Mañana', pm: 'Noche', any: 'Una vez al día', daily: 'Todos los días',
      rbDo: 'ReBuilder 2407 en sus pies', rbHow: '30 min, dos veces al día, con 6 a 8 horas entre sesiones',
      anDo: () => 'Almohadillas de luz Anodyne en pies y pantorrillas', thDo: 'Luz TheraRay',
      lightHow: (min, times) => blank(min) + ' min por área, ' + blank(times) + ' vez/veces al día',
      thHow: times => '30 a 60 seg por área, ' + blank(times) + ' vez/veces al día',
      kitDo: 'Kit de nutrición', kitHow: 'Siga las instrucciones que vienen con su kit',
      feetDo: 'Revisar sus pies', feetHow: '2 minutos, todos los días',
      visH: 'Su calendario de visitas',
      visCols: ['Semana', 'Fecha', 'Qué pasa'],
      vis: { d1: 'Inicio: equipos, kit y entrenamiento. Medidas del Día 1.', wk: t => t === 'Complete' ? 'Visita NeuroPath con ondas de choque' : 'Visita NeuroPath', ins: 'Visita semanal (facturada al seguro)', w12: 'Repetimos sus medidas y planeamos el siguiente paso. Hablamos del resurtido del kit.' },
      visNone: 'Su programa se hace en casa. Lo vemos el Día 1 y en la semana 12 para repetir sus pruebas.',
      rbH: 'Cómo usar su ReBuilder 2407', rbK: 'Reeducación nerviosa',
      rb: [
        'Limpie la planta de los pies (la parte de adelante) con alcohol para que las almohadillas peguen (sin crema antes de la sesión).',
        'Conecte el cable al equipo y meta las puntas hasta el fondo en 2 almohadillas. Ponga una almohadilla en la parte de adelante de la planta de cada pie.',
        'Los primeros 2 a 3 días: use la intensidad 1, apenas lo suficiente para notar los pulsos.',
        'Después: súbale hasta sentir un hormigueo bastante fuerte y un poco de movimiento en la pantorrilla, luego bájele hasta que sea tan suave que podría dormirse. La comodidad decide el nivel, no el número.',
        'Haga 30 minutos, dos veces al día, con 6 a 8 horas entre sesiones. El equipo se apaga solo después de unos 30 minutos.',
        'Gire la perilla de intensidad hasta apagarla después de cada sesión. Guarde las almohadillas en su hoja de plástico en un lugar fresco y seco.',
        'Funciona con una batería de 9 voltios que dura unos 30 días. Dele unos 30 días para ver cómo le funciona.'
      ],
      rbSafe: 'Nunca ponga las almohadillas en el cuello. Si sus síntomas aumentan, descanse uno o dos días y vuelva a empezar con menos intensidad.',
      anH: 'Cómo usar sus almohadillas de luz Anodyne', thH: 'Cómo usar su luz TheraRay', lightK: 'Fotobiomodulación',
      an: [
        'Siéntese con los pies descalzos (sin calcetines). Meta la parte de adelante del pie en la sandalia y apoye el talón en la almohadilla del pie. Sujete la almohadilla de la pantorrilla atrás de la pantorrilla, firme pero no apretada.',
        'Encienda el equipo. Cada sesión dura 30 minutos y el equipo se apaga solo. Nunca trate una misma área por más de 30 minutos.',
        'Si la usa más de una vez al día, espere de 3 a 4 horas entre sesiones en la misma pierna.',
        'Levante las almohadillas cada 10 minutos para revisar su piel. Un color rosado leve que desaparece es normal.',
        'No se pare sobre las almohadillas ni las presione fuerte, y no se duerma durante la sesión.',
        'No use las almohadillas sobre parches para el dolor o pomadas de calor (como Bengay o Icy Hot), sobre un cáncer activo, cerca del vientre durante el embarazo, ni sobre piel abierta o muy sensible.',
        'Limpie las almohadillas solo con un trapo húmedo. Nunca las meta al agua.'
      ],
      th: [
        'Use su TheraRay exactamente como le enseñamos en su primera cita.',
        'Sesiones: 30 a 60 segundos por área, ____ veces al día (el Dr. Rudy lo llena).',
        'Revise su piel durante y después de cada sesión. Un color rosado leve que desaparece es normal.',
        'No la use sobre parches para el dolor o pomadas de calor, sobre un cáncer activo, cerca del vientre durante el embarazo ni sobre piel abierta, y no se duerma durante la sesión.'
      ],
      lightStop: 'Pare y llámenos si las almohadillas se sienten demasiado calientes, o si su piel sigue roja como quemada por el sol por más de 8 horas.',
      thStop: 'Pare y llámenos si la luz se siente demasiado caliente, o si su piel sigue roja como quemada por el sol por más de 8 horas.',
      kitH: 'Su kit de nutrición',
      kitP: k => 'Su kit ' + k + ' es un suministro de 3 meses de apoyo nutricional específico. Viene con sus propias instrucciones. Sígalas y tome cada producto exactamente como dice su etiqueta.',
      kitTip: 'Traiga todos los frascos a su visita de la semana 12 para planear su resurtido.',
      feetH: 'Cuidado diario de los pies',
      feet: [
        'Revise arriba, abajo y entre los dedos todos los días. Use un espejo o pida ayuda si lo necesita.',
        'Lave y seque bien sus pies, sobre todo entre los dedos. Ponga crema arriba y abajo, no entre los dedos.',
        'Use calcetines y zapatos que le queden bien. No camine descalzo, ni en casa.',
        'Pruebe el agua del baño con el codo, no con los pies. No use cojines eléctricos en los pies.'
      ],
      callH: 'Llámenos si nota',
      call: [
        'Una llaga, ampolla o cortada en el pie que no sana.',
        'Un pie rojo, caliente o hinchado.',
        'Piel que sigue roja más de 8 horas después de la luz, o cualquier quemadura.',
        'Síntomas que empeoran y siguen peor por más de 2 días.',
        'Debilidad nueva, o una caída.'
      ],
      okH: 'Normal, no se preocupe',
      ok: [
        'Hormigueo durante el ReBuilder, y un pequeño brinco en la pantorrilla cuando le sube.',
        'Piel rosada leve después de la luz que desaparece.',
        'Días buenos y días malos. Los cambios en los nervios son graduales, así que medimos el progreso en semanas, no en días.',
        'Notar más sus pies al ponerles atención.'
      ],
      erH: 'Vaya a emergencias o llame al 911 si tiene',
      er: 'Debilidad repentina, pérdida del control de la vejiga o el intestino, o una infección en el pie con fiebre.',
      contact: '¿Preguntas? Llámenos o mándenos un texto al (817) 420-7696. Nos da gusto tenerle aquí.',
      sign: 'Dr. Rudy',
      note: 'NeuroPath apoya la salud de los nervios y no reemplaza a su médico. Siga sus medicamentos recetados y el control de su azúcar. Los pasos de los equipos siguen las guías de los fabricantes.'
    }
  };
  function blank(v) { return v ? '<span class="blank">' + esc(v) + '</span>' : '<span class="blank">&nbsp;</span>'; }

  // ───────────────────────── data ─────────────────────────
  const PAYS = [['pif', 'Paid in full (5% off)'], ['carecredit', 'Financing: CareCredit'], ['cherry', 'Financing: Cherry']];

  /** Which devices a plan includes: { rb, anodyne (0/1/2), thera, best } */
  function devicesOf(plan) {
    const n = N().norm(plan);
    if (n.tier === 'Complete') return { rb: true, anodyne: 2, thera: false, best: false };
    const rb = n.tier === 'Standard' || n.device === 'ReBuilder 2407';
    const best = n.tier === 'Essentials' && n.device === 'Best fit';
    const either = n.device === 'Either';
    return { rb, anodyne: n.device === 'Anodyne' ? 1 : 0, thera: n.device === 'TheraRay', best, either };
  }

  /**
   * Everything the agreement and care packet need, from the plan, the prices and the waiting-room picks.
   * o = { lang, first, last, date, start, plan, pay, clinician, care:{anodyneTimes,theraTimes} }
   */
  function data(prices, o) {
    const n = N().norm(o.plan), pr = N().price(prices, o.plan);
    if (!n.tier) throw new Error('Pick a program.');
    if (!n.kit) throw new Error('Pick a nutrition kit.');
    if (!pr) throw new Error('Prices are not loaded.');
    const pay = PAYS.some(p => p[0] === o.pay) ? o.pay : 'pif';
    const perVisit = n.visits === 'program' ? +((prices.visitValue || {})[n.tier] || 0) / 12 : 0;
    const pifRate = 1 - (prices.pifDiscount != null ? +prices.pifDiscount : 0.05);
    return {
      lang: o.lang === 'es' ? 'es' : 'en', first: String(o.first || '').trim(), last: String(o.last || '').trim(),
      date: o.date || '', start: o.start || '', plan: n, pay,
      list: pr.list, fee: pay === 'pif' ? pr.pif : pr.list,
      refundVisit: Math.round(perVisit * (pay === 'pif' ? pifRate : 1) * 100) / 100,
      clinician: o.clinician || 'Jonathan Urrutia, DC',
      care: Object.assign({}, CARE_DEFAULTS, Object.fromEntries(Object.entries(o.care || {}).filter(e => e[1] !== '' && e[1] != null)))
    };
  }

  const fullName = d => [d.first, d.last].filter(Boolean).join(' ');
  const list = (a, tag) => '<' + (tag || 'ul') + '>' + a.map(x => '<li>' + x + '</li>').join('') + '</' + (tag || 'ul') + '>';
  const escList = a => a.map(esc);

  function devicesWords(d, lang) {
    const t = N().devicesText(d.plan);
    if (lang !== 'es') return t;
    return t.replace('Anodyne or TheraRay (pick at start)', 'Anodyne o TheraRay (se elige al empezar)')
      .replace('1 best-fit device (pick at start)', '1 equipo ideal (se elige al empezar)').replace(' or ', ' o ');
  }

  // ───────────────────────── agreement ─────────────────────────
  /**
   * The agreement as a whole HTML document.
   * s = signing state: { sig: dataURL of the patient's drawn signature, printed: name, signedAt: text, clinic: who accepted, clinicAt: text }
   * With no s (or no sig), the signature block prints blank lines to sign on paper.
   */
  function agreementHtml(d, s) {
    const lang = d.lang, t = AG[lang], n = d.plan, C = P();
    s = s || {};
    const visit = n.visits === 'program' ? t.visProg(n.tier) : n.visits === 'insurance' ? t.visIns : t.visNone;
    const lender = d.pay === 'cherry' ? 'Cherry' : 'CareCredit';
    const fee = '<td class="amt">' + money(d.fee) + '</td>';
    const rows = [
      [t.rows.prog, esc(t.prog(n.tier))], [t.rows.dev, esc(devicesWords(d, lang))], [t.rows.kit, esc(t.kit(n.kit))],
      [t.rows.vis, esc(visit)], [t.rows.pay, esc(t.pay[d.pay]) + (d.pay === 'pif' ? '<div class="small">' + esc(t.feeNote.pif(money(d.list))) + '</div>' : '')]
    ];
    const blocks = [];
    blocks.push('<p class="lead">' + esc(t.lead(d.first || fullName(d))) + '</p>');
    blocks.push('<h2>' + esc(t.progH) + '</h2><table class="kv">' + rows.map(r => '<tr><td class="k">' + esc(r[0]) + '</td><td>' + r[1] + '</td></tr>').join('') +
      '<tr><td class="k">' + esc(t.rows.fee) + '</td>' + fee + '</tr></table>');
    blocks.push('<h2>' + esc(t.termsH) + '</h2>');
    t.t.forEach((sec, i) => {
      let items = sec[1];
      if (i === 1) items = t.refund(d);
      else if (i === 3) items = escList(t.visits(d));
      else items = items.filter(x => d.pay !== 'pif' || x.indexOf('{lender}') < 0).map(x => esc(x.replace('{lender}', lender)));
      blocks.push('<div class="term"><h3>' + esc(sec[0]) + '</h3>' + list(items) + '</div>');
    });
    const sigImg = s.sig ? '<img src="' + esc(s.sig) + '" alt="">' : '';
    const clinic = s.clinic ? '<span class="typed">' + esc(s.clinic) + '</span>' : '';
    blocks.push('<div class="box sage"><h3>' + esc(t.ackH) + '</h3><p style="font-size:12.5px;margin:0">' + esc(t.ack(n.tier)) + '</p>' +
      '<div class="sigs"><div><div class="sigline">' + sigImg + '</div><div class="siglbl">' + esc(t.sigPt) + (s.sig && s.signedAt ? ' · ' + esc(t.eSigned(s.signedAt)) : '') + '</div></div>' +
      '<div><div class="sigline">' + clinic + '</div><div class="siglbl">' + esc(t.sigClinic) + (s.clinic && s.clinicAt ? ' · ' + esc(t.eAccepted('', s.clinicAt).replace(/^ · /, '')) : '') + '</div></div></div>' +
      '<div class="sigrow"><div><div class="val">' + esc(s.sig ? (s.printed || fullName(d)) : '') + '</div><div class="siglbl">' + esc(t.name) + '</div></div>' +
      '<div><div class="val">' + esc(s.sig ? C.fmtDate(d.date, lang) : '') + '</div><div class="siglbl">' + esc(t.sigDate) + '</div></div></div></div>');
    blocks.push('<p class="small" style="margin-top:6px">' + esc(t.legal) + '</p>');
    return C.docHtml({
      lang, eyebrow: t.eyebrow(n.tier), title: t.title, sub: t.sub,
      meta: [[t.patient, fullName(d)], [t.date, C.fmtDate(d.date, lang)], [t.doctor, 'Dr. Rudy (' + d.clinician + ')']],
      blocks
    });
  }

  // ───────────────────────── care packet ─────────────────────────
  function careHtml(d) {
    const lang = d.lang, t = CARE[lang], n = d.plan, C = P(), dv = devicesOf(n), c = d.care;
    const blocks = [];
    blocks.push('<p class="lead">' + esc(t.lead(d.first || fullName(d))) + '</p>');
    // at a glance
    const A = AG[lang];
    const visit = n.visits === 'program' ? A.visProg(n.tier) : n.visits === 'insurance' ? A.visIns : A.visNone;
    blocks.push('<h2>' + esc(t.glanceH) + '</h2><table class="kv">' +
      [[A.rows.prog, A.prog(n.tier)], [A.rows.dev, devicesWords(d, lang)], [A.rows.kit, A.kit(n.kit)], [A.rows.vis, visit]]
        .map(r => '<tr><td class="k">' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join('') + '</table>');
    // daily routine
    const day = [];
    if (dv.rb) day.push([t.am + ' + ' + t.pm, esc(t.rbDo), esc(t.rbHow)]);
    if (dv.anodyne) day.push([t.daily, esc(t.anDo(dv.anodyne)), t.lightHow(c.anodyneMin, c.anodyneTimes)]);
    if (dv.thera) day.push([t.daily, esc(t.thDo), t.thHow(c.theraTimes)]);
    if (dv.either || dv.best) day.push([t.daily, esc(lang === 'es' ? 'Su equipo en casa (se elige al empezar)' : 'Your home device (we pick it at your start)'), esc(lang === 'es' ? 'Como le enseñamos al empezar' : 'As shown at your start')]);
    day.push([t.daily, esc(t.kitDo), esc(t.kitHow)]);
    day.push([t.daily, esc(t.feetDo), esc(t.feetHow)]);
    blocks.push('<h2>' + esc(t.dayH) + '</h2><table class="grid"><thead><tr>' + t.dayCols.map(x => '<th>' + esc(x) + '</th>').join('') + '</tr></thead><tbody>' +
      day.map(r => '<tr><td style="width:24%"><b>' + esc(r[0]) + '</b></td><td>' + r[1] + '</td><td style="width:34%">' + r[2] + '</td></tr>').join('') + '</tbody></table>');
    // visits
    if (n.visits === 'none') {
      const rows = [[1, d.start, t.vis.d1], [12, d.start ? C.addDays(d.start, 77) : '', t.vis.w12]];
      blocks.push('<h2>' + esc(t.visH) + '</h2><p class="small" style="margin:0 0 4px">' + esc(t.visNone) + '</p>' + visTable(t, rows, lang));
    } else {
      const rows = [];
      for (let w = 1; w <= 12; w++) rows.push([w, d.start ? C.addDays(d.start, (w - 1) * 7) : '', w === 1 ? t.vis.d1 : w === 12 ? t.vis.w12 : n.visits === 'insurance' ? t.vis.ins : t.vis.wk(n.tier)]);
      blocks.push('<h2>' + esc(t.visH) + '</h2>' + visTable(t, rows, lang));
    }
    // devices
    if (dv.rb) blocks.push('<h2>' + esc(t.rbH) + '</h2><p class="small" style="margin:0 0 4px">' + esc(t.rbK) + '</p>' + list(escList(t.rb), 'ol') + '<div class="box gold small"><b>' + esc(t.rbSafe) + '</b></div>');
    if (dv.anodyne) blocks.push('<h2>' + esc(t.anH) + '</h2><p class="small" style="margin:0 0 4px">' + esc(t.lightK) + '</p>' + list(escList(t.an), 'ol') + '<div class="box gold small"><b>' + esc(t.lightStop) + '</b></div>');
    if (dv.thera) blocks.push('<h2>' + esc(t.thH) + '</h2><p class="small" style="margin:0 0 4px">' + esc(t.lightK) + '</p>' +
      list(escList(t.th).map(x => x.includes('____') ? (c.theraTimes ? x.replace(/ \([^)]*\)\.$/, '.') : x).replace('____', blank(c.theraTimes)) : x), 'ol') +
      '<div class="box gold small"><b>' + esc(t.thStop) + '</b></div>');
    // kit
    blocks.push('<h2>' + esc(t.kitH) + '</h2><p style="font-size:12.5px;color:var(--ink-md)">' + esc(t.kitP(n.kit)) + '</p>' +
      '<p class="small" style="margin-top:4px">' + esc(t.kitTip) + '</p>');
    // feet + watch
    blocks.push('<h2>' + esc(t.feetH) + '</h2>' + list(escList(t.feet)));
    // watch lists: leave out the lines about a device they don't have (ReBuilder line is ok[0]; light lines are call[2] and ok[1])
    const light = dv.anodyne || dv.thera || dv.either || dv.best, rbAny = dv.rb || dv.best;
    const call = t.call.filter((x, i) => i !== 2 || light), ok = t.ok.filter((x, i) => (i !== 0 || rbAny) && (i !== 1 || light));
    blocks.push('<div class="two"><div><h2>' + esc(t.callH) + '</h2>' + list(escList(call)) + '</div><div><h2>' + esc(t.okH) + '</h2>' + list(escList(ok)) + '</div></div>');
    blocks.push('<div class="box red"><b>' + esc(t.erH) + ':</b> ' + esc(t.er) + '</div>');
    blocks.push('<div class="box sage" style="margin-top:8px"><p style="margin:0;font-size:13px">' + esc(t.contact) + '</p><p style="margin:4px 0 0;font-family:\'DM Serif Display\',Georgia,serif;font-size:18px;color:var(--sage-dk)">' + esc(t.sign) + '</p></div>' +
      '<p class="small" style="margin-top:6px">' + esc(t.note) + '</p>');
    return C.docHtml({
      lang, eyebrow: t.eyebrow(n.tier), title: t.title, sub: t.sub,
      meta: [[t.patient, fullName(d)], [t.start, d.start ? C.fmtDate(d.start, lang) : ''], [t.doctor, 'Dr. Rudy']],
      blocks
    });
  }
  function visTable(t, rows, lang) {
    const C = P();
    return '<table class="grid"><thead><tr>' + t.visCols.map(x => '<th>' + esc(x) + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map(r => '<tr><td class="c" style="width:12%"><b>' + r[0] + '</b></td><td style="width:18%">' + (r[1] ? esc(C.fmtShort(r[1], lang)) : '') + '</td><td>' + esc(r[2]) + '</td></tr>').join('') + '</tbody></table>';
  }

  // ───────────────────────── PDFs (browser) ─────────────────────────
  const who = d => fullName(d);
  /** Agreement PDF bytes. s = signing state (see agreementHtml); none = blank lines for paper. */
  const agreementPdf = (d, s) => P().pdf(agreementHtml(d, s), (d.lang === 'es' ? 'Acuerdo NeuroPath · ' : 'NeuroPath agreement · ') + who(d));
  const carePdf = d => P().pdf(careHtml(d), (d.lang === 'es' ? 'Paquete de cuidado NeuroPath · ' : 'NeuroPath care packet · ') + who(d));
  /** Printable set: blank agreement + care packet, one PDF. */
  async function printSet(d) {
    const [a, c] = [await agreementPdf(d), await carePdf(d)];
    return P().merge([a, c], 'NeuroPath agreement + care packet · ' + who(d));
  }

  const api = { CARE_DEFAULTS, UNCONFIRMED, PAYS, devicesOf, data, agreementHtml, careHtml, agreementPdf, carePdf, printSet };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NPPaper = api;
})(typeof window !== 'undefined' ? window : globalThis);
