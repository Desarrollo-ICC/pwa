// Textos del Figma (móvil, dic. 2026) para Políticas del Hotel, Políticas de Reserva, Circuitos y Clases de Ski.
// Idempotente: actualiza el contenido de bloques existentes por página + inicio del título.
// Sintaxis de listas (ver components/RichText.tsx): "- " viñeta, "  - " viñeta anidada,
// "#1. " numeral de nivel 1, "##a. " nivel 2, "###i. " nivel 3 (el marcador se escribe tal como lo muestra el Figma).
// Uso: npx tsx scripts/figma-text-sync.ts   |   bash scripts/prod.sh scripts/figma-text-sync.ts
import './_env';
import { and, eq, like, sql } from 'drizzle-orm';
import { db } from '../lib/db/index';
import { infoPages as T, roomInfo as R, restaurantItems as I } from '../lib/db/schema';

const HTC = 'Hotel Termas Chillán';
const VOUCHER = '“Voucher o Comprobante de Reserva”';

const TEXTS: [page: string, titleStart: string, content: string][] = [
  // ── Políticas del Hotel (reglamento) ──
  ['reglamento', '1. Datos', 'Reserva nominativa y quedará registrada a nombre del suscriptor del "Voucher o Comprobante de Reserva". Al momento de efectuarla deberás informar tu correo electrónico, domicilio y número de contacto.'],
  ['reglamento', '3. Obligaciones', [
    '- Al momento del Check-in debe estar pagado el 100% de la tarifa correspondiente.',
    `- Se solicitará una Tarjeta de Crédito como garantía, siendo obligatorio presentarla. En ese momento autorizarás a que ${HTC} te descuente la suma de $400.000 (Cuatrocientos mil pesos) por cada habitación reservada por el titular, suma que será restituida al momento de hacer el Check-out y te será entregado el comprobante respectivo de cancelación.`,
    `- En el caso en que el Cliente no cumpla con la obligación de egreso regulada en el numeral 5 siguiente, autoriza irrevocablemente para que ${HTC} haga los cargos correspondientes por consumos no incluidos en los programas o extras, el saldo por pagar del programa reservado, las multas por las infracciones y en general cualquier suma adeudada por el Cliente o Huésped originada por la estadía en el Hotel.`,
  ].join('\n')],
  ['reglamento', '4. Horarios', [
    '- Check-in: a partir de las 16:00 hrs.',
    '- Check-out: hasta las 12:00 hrs.',
    '- Extraordinariamente y sujeto a disponibilidad, se podrá autorizar el late Check-out de acuerdo con las siguientes condiciones:',
    '##a. Entre las 12:00 hrs. y las 16:00 hrs. tendrá el valor equivalente al 50% de la tarifa diaria por persona, con derecho a almorzar.',
    '##b. Desde las 16:00 hrs. en adelante tendrá el valor equivalente al 100% de la tarifa diaria por persona.',
  ].join('\n')],
  ['reglamento', 'Condiciones de anulación', [
    `#1. El pasajero se obliga a respetar la reserva en las condiciones establecidas en ella. Toda modificación que desee formular a esta, relativa a su fecha, duración y demás términos, deberá convenirse expresamente con ${HTC}, quien podrá rechazar por razones de disponibilidad u otras causas, sin necesidad de justificar o acreditar.`,
    `##a. Todas las solicitudes de anulación de una reserva, deberá ser requerida por escrito a reservas@termaschillan.cl. Solo se considerará anulada, una vez recibida la respuesta de ${HTC}.`,
    `##b. Si el pasajero solicita anular su reserva con a lo menos 30 días de anticipación a la fecha en que deba empezar a hacer uso de su estadía, ${HTC} le otorgará una Carta de Crédito que podrá ser usada en una próxima reserva por el total del monto pagado. El uso de la Carta de Crédito deberá realizarse dentro de los siguientes 12 meses siguientes a que se cursó la reserva original. Pasado los 12 meses, la Carta de Crédito no tendrá validez. No hay devolución de dinero.`,
    `##c. Si el pasajero solicita anular su reserva entre 29 y 10 días de anticipación a la fecha de ingreso al hotel, ${HTC} le otorgará una Carta de Crédito para ser usada en una próxima reserva por el 50% del monto pagado. El uso de la Carta de Crédito deberá realizarse dentro de los siguientes 12 meses a que se cursó la reserva original. Pasado los 12 meses, la Carta de Crédito no tendrá validez. No hay devolución de dinero.`,
    '##d. Si el pasajero solicita anular – dejar sin efecto - su reserva con menos de 10 días de anticipación a la fecha de ingreso al Hotel, NO TENDRÁ DERECHO A DEVOLUCION DEL PAGO REALIZADO NI TAMPOCO AL OTORGAMIENTO DE UNA CARTA DE CRÉDITO.',
    `##e. Se considerará anulada la reserva, si cumplidas las 15:00 horas del día siguiente a la fecha de ingreso establecido en el ${VOUCHER}, el pasajero no se haya registrado en la recepción del ${HTC}. En tal caso, no existirá devolución del pago realizado ni tampoco al otorgamiento de una Carta de Crédito.`,
    `##f. Las partes estipulan que las sumas a las que se hace referencia en las letras B, C, D y E, sin perjuicio del otorgamiento de la Carta de Crédito cuando corresponda, quedarán a beneficio de ${HTC}, a título de indemnización anticipada de perjuicios de conformidad con lo prescrito en los artículos 1535 y siguientes del Código Civil de Chile.`,
    `##g. El pasajero que cambie la fecha de su reserva, y esta sea autorizada por el ${HTC}, deberá pagar las tarifas vigentes a la fecha de su nueva estadía.`,
  ].join('\n\n')],
  ['reglamento', 'Modificación de la Reserva', [
    '#2. El cambio de la fecha de la reserva, requerida por el pasajero, cualquiera que sea la causa que la origine, queda sujeta a las siguientes condiciones:',
    `##b. Toda solicitud de cambio de fecha de la reserva deberá hacerse por escrito a reservas@termaschillan.cl. Solo se considerará respondida la petición una vez recibida la respuesta del ${HTC}.`,
    `##c. Si el pasajero solicita el cambio de la fecha de reserva con a lo menos 30 días de anticipación a la fecha de ingreso establecida en el ${VOUCHER}, la modificación no tendrá costo alguno para éste.`,
    `##d. Si el pasajero solicita el cambio de la fecha de reserva con a lo menos 15 días de anticipación a la fecha del ingreso establecida en el ${VOUCHER}, tendrá un costo para este ascendente al 20% del valor de la reserva.`,
    `##e. Si el pasajero solicita el cambio de la fecha de reserva con menos de 15 días de anticipación a la fecha del ingreso establecida en el ${VOUCHER}, tendrá un costo para este ascendente al 30% del total de la reserva.`,
    `##f. El pasajero que cambie la fecha de su reserva, y ésta sea autorizada por el ${HTC}, deberá pagar las tarifas vigentes a la fecha de su nueva estadía.`,
  ].join('\n')],
  ['reglamento', 'Programas', [
    '#3. En el caso de las estadías contratadas como programas de invierno de 7, 4 y 3 noches o programas de verano de 1 o más noches, el monto a pagar por el pasajero al realizar la reserva debe ser por el total del programa.',
    '#4. No se efectuarán devoluciones ni se otorgarán Cartas de Crédito por servicios no consumidos o no ocupados (abandono del hotel antes que termine el programa, etc.), cualesquiera sean las causas o razones que origine esa situación.',
  ].join('\n\n')],
  ['reglamento', 'Actividades realizadas', `#5. ${HTC} no es responsable en ningún caso por los programas, viajes, traslados y en general por actividades que no sean desarrolladas directamente por este, aún cuando se hayan comprado, facilitado u obtenido por su intermedio.`],
  ['reglamento', 'Cierre por Falta', [
    '#6. En la eventualidad de un cierre total del Mountain Park o del Centro de Ski Nevados de Chillán por falta de nieve, durante fechas establecidas en el tarifario como de "Invierno", te avisaremos de la forma más expedita, a fin de que puedas elegir alguna de las siguientes opciones:\n###i. Solicitar cambio de fecha durante la misma temporada manteniendo la tarifa pagada, independiente de la nueva fecha que reserves. Sujeto a disponibilidad.',
    '###ii. Solicitar una Carta de Crédito para ser utilizada en una próxima reserva por el total del monto abonado, la que deberá ser utilizada en un plazo máximo de 12 meses a partir de la fecha establecida en dicha carta, manteniendo la tarifa pagada independiente de la nueva fecha que reserves. Sujeto a disponibilidad.',
    '###iii. Solicitar la devolución del dinero abonado. En este caso la transferencia o abono será realizado en un plazo máximo de 30 días.',
    '###iv. Mantener su reserva.',
  ].join('\n\n')],
  ['reglamento', 'Traslado', [
    `#8. El traslado terrestre y/o aéreo incluido en los paquetes turísticos entre las ciudades de Santiago y Chillán, Santiago y Concepción, Chillán y Termas de Chillán, Concepción y Termas de Chillán y viceversa, es realizado por terceros, ajenos a HOTEL TERMAS CHILLÁN, quien sólo actúa como intermediario y en consecuencia no será responsable por los gastos incurridos por los pasajeros debido al cierre de caminos y/o aeropuertos, sea total o parcial, con prescindencia de la causa. No obstante, hará sus mejores esfuerzos para facilitar dicha situación en la medida de lo posible. Si los pasajeros se encuentran impedidos de llegar al ${HTC} deberán incurrir directamente con los gastos de su estadía. Sin perjuicio de ello, las noches de estadía no ocupadas en el Hotel por esta situación te darán derecho a un crédito, el que podrás usar a tu elección de la siguiente forma:`,
    '##a. Elegir si tu crédito devengado por el no uso lo traspasas a tu cuenta de extras.',
    '##b. Elegir si tu crédito devengado por el no uso lo utilizas para una futura reserva dentro de la misma temporada.',
    '##c. En ambos casos el monto del crédito será el equivalente a la suma total pagada.',
    '##d. Elegir si tu crédito devengado por el no uso lo utilizas en la temporada inmediatamente siguiente, en cuyo caso se te otorgará una Carta de Crédito, la que será equivalente al 50% de tus noches perdidas. No hay devolución de dinero.',
  ].join('\n\n')],

  // ── Políticas de Reserva ──
  ['politicas-reserva', 'Reserva y Pago', [
    '- La reserva es personal e intransferible y queda registrada a nombre del titular del voucher.',
    '- Al reservar deberás proporcionar correo electrónico, dirección y teléfono de contacto.',
    '- La reserva online requiere el pago del 100% del programa. Los consumos adicionales no están incluidos.',
  ].join('\n')],
  ['politicas-reserva', 'Cierre del Centro', [
    'Antes del viaje:',
    '- Si el Centro de Ski permanece totalmente cerrado por falta de nieve, podrás elegir entre:',
    '  - Cambiar la fecha de su reserva.',
    '  - Solicitar una Carta de Crédito (vigencia 12 meses).',
    '  - Solicitar devolución del dinero (hasta 30 días).',
    '  - Mantener la reserva.',
    '',
    'Durante la estadía, podrá optar por:',
    '  - Finalizar la estadía y recibir una Carta de Crédito por las noches no utilizadas.',
    '  - Finalizar la estadía y solicitar devolución del saldo pendiente.',
    '  - Continuar con la reserva.',
  ].join('\n')],
  ['politicas-reserva', 'Traslados', [
    'Los traslados incluidos en algunos programas son operados por empresas externas.',
    '',
    `${HTC} actúa únicamente como intermediario y no es responsable por retrasos, cancelaciones o cierres de caminos y aeropuertos.`,
    '',
    'Si el huésped no puede llegar al hotel por estas causas, las noches no utilizadas podrán transformarse en un crédito, el cual podrá:',
    '  - Aplicarse a consumos extras.',
    '  - Utilizarse en una nueva reserva dentro de la misma temporada.',
    '  - Utilizarse en la temporada siguiente mediante una Carta de Crédito equivalente al 50% de las noches perdidas, según corresponda. No hay devolución de dinero.',
  ].join('\n')],
];

// Reemplazos puntuales dentro de un bloque (no pisan el resto del texto)
const REPLACES: [page: string, from: string, to: string][] = [
  ['circuitos-hidrotermales', 'Masaje Descontracturante · 50 min — Trabaja profundo sobre la musculatura ya preparada por el calor.', 'Masaje Descontracturante · 50 min — Te sugerimos tomar este masaje para trabajar profundo sobre la musculatura ya preparada por el calor.'],
  ['circuitos-hidrotermales', 'Masaje con Piedras Calientes · 50 min — Sella la hidratación y equilibra la energía.', 'Masaje con Piedras Calientes · 50 min — Te sugerimos tomar este masaje para sellar la hidratación y equilibrar la energía.'],
  ['clases-ski', 'la clase sea en Hotel Termas de Chillán, de lo contrario', 'la clase sea en Hotel Termas Chillán, de lo contrario'],
];

(async () => {
  for (const [page, start, content] of TEXTS) {
    const rows = await db.update(T).set({ content }).where(and(eq(T.page, page), like(T.title, `${start}%`))).returning();
    console.log(`${rows.length === 1 ? 'ok ' : `¡${rows.length} filas!`} ${page} · ${start}`);
  }
  for (const [page, from, to] of REPLACES) {
    const rows = await db.update(T).set({ content: sql`replace(${T.content}, ${from}, ${to})` }).where(and(eq(T.page, page), like(T.content, `%${from}%`))).returning();
    console.log(`${rows.length} reemplazo(s) ${page} · ${from.slice(0, 40)}…`);
  }
  // Experiencias: el Figma no lleva texto entre el título y las categorías
  const r = await db.update(T).set({ content: '' }).where(and(eq(T.page, 'ui-actividades'), eq(T.title, 'Intro general'))).returning();
  console.log(`${r.length} · ui-actividades · Intro general vaciado`);

  // Cómo llegar (Excel de revisión, pestaña "Cómo llegar"): "Seguridad en la Ruta" se mantiene visible y el
  // botón "Plan de Invierno" (obs. 9) abre la infografía de la SEREMI entregada en ese mismo Excel
  await db.update(T).set({ active: true }).where(and(eq(T.page, 'como-llegar'), like(T.title, 'Seguridad en la Ruta%')));
  const pi = await db.update(T).set({ active: true, content: '/images/plan-invierno-2026.jpg' }).where(and(eq(T.page, 'como-llegar'), eq(T.block, 'button'), eq(T.title, 'Plan de Invierno'))).returning();
  console.log(`${pi.length} · como-llegar · botón Plan de Invierno activado`);
  // Título de cabecera de la página de políticas, como en el Figma
  await db.update(T).set({ pageTitle: 'Reglamentos & Políticas del Hotel' }).where(eq(T.page, 'reglamento'));

  // ── Habitación (room_info) ──
  const room = async (section: string, title: string, set: Partial<typeof R.$inferInsert>) => {
    const rows = await db.update(R).set(set).where(and(eq(R.section, section), eq(R.title, title))).returning();
    if (rows.length) console.log(`ok  habitación · ${section} · ${title}`);
  };
  await room('almohadas', 'Pluma con Tratamiento Antialérgico', { title: 'Pluma con Tratamiento Antialérgico:' });
  await room('almohadas', 'Fibra Sintética', { title: 'Fibra Sintética:' });
  await room('climatizacion', 'Climatización', { content: 'Controle la temperatura desde la pantalla táctil ubicada en su habitación.' });
  await room('climatizacion', 'Encender', { content: 'Presione On / Off' });
  for (const n of [1, 2, 3]) await room('tv', `Paso ${n}`, { title: `Paso ${n}:` });
  // "Adicionalmente:" — párrafo suelto entre la almohada por defecto y las opcionales
  const hasAdic = await db.select().from(R).where(and(eq(R.section, 'almohadas'), eq(R.title, 'Adicionalmente')));
  const pluma = await db.select().from(R).where(and(eq(R.section, 'almohadas'), like(R.title, 'Pluma con Tratamiento%')));
  if (!hasAdic.length && pluma.length) {
    await db.update(R).set({ order: sql`${R.order} + 1` }).where(sql`${R.order} > ${pluma[0].order}`);
    await db.insert(R).values({ section: 'almohadas', title: 'Adicionalmente', content: 'Adicionalmente:', order: pluma[0].order + 1 });
    console.log('ok  habitación · almohadas · Adicionalmente (nuevo)');
  }

  // Tratamientos: en el Figma esta tarjeta deja dos líneas en blanco bajo la descripción
  await db.execute(sql`update spa_services set description = rtrim(description, E'\n ') || E'\n' where name = 'Circuito Trabajólico'`);

  // ── La Grieta · Licores y Bebidas: una fila por producto, como en el Figma.
  //    Precio solo donde el Figma lo trae; donde muestra "$----" queda vacío (pendiente del hotel).
  const GRIETA: Record<string, [string, string][]> = {
    'Pisco': [['Waqar 40°', '$5.500'], ['Bou Legado', '$9.900']],
    'Whisky': [['J.W. Blue Label', ''], ['Akashi', ''], ['Chivas 18', ''], ['Jack Daniel’s', '']],
    'Cognac & Brandy': [['Hennessy XO', '$22.500'], ['Carlos I', '$67.900']],
    'Gin': [['Mary Le Bone', ''], ["Hendrick's", ''], ['Tanqueray', '']],
    'Tequila': [['Don Julio Reposado', '$7.000'], ['Mezcal 400 Conejo', '$9.900']],
    'Ron': [['Zacapa XO', ''], ['Havana 7 años', ''], ['Ron Kraken', '']],
    'Vodka': [['Grey Goose', ''], ['Belvedere', ''], ['Stoli', '']],
    'Licores': [['Jagermeister', ''], ['Grand Marnier', ''], ['Baileys', ''], ['Trä Kal', '']],
    'Vinos Espumosos': [['Moet Chandon Brut', ''], ['Estelado Rose', '']],
    'Cervezas': [['Kunstmann', ''], ['Tamango', ''], ['Shangrila', ''], ['Prócer', ''], ['Kross', '']],
    'Sin Alcohol': [['Virgin Mary', ''], ['Virgin Colada', ''], ['Limonadas', ''], ['Jugos', '']],
    'Refrescos y Aguas': [['Red Bull', ''], ['San Pellegrino', ''], ['Bebidas', '']],
  };
  const grouped = (await db.select().from(I).where(eq(I.restaurant, 'lagrieta')))
    .filter(r => ['Destilados y Licores', 'Bebidas con y sin Alcohol'].includes(r.category) && r.name.includes(' / ') && GRIETA[r.subcategory ?? '']);
  for (const row of grouped) {
    const { id: _id, ...base } = row;
    const items = GRIETA[row.subcategory ?? ''];
    await db.delete(I).where(eq(I.id, row.id));
    await db.insert(I).values(items.map(([name, price], i) => ({ ...base, name, price: price || null, order: row.order + i, translations: null })));
    console.log(`ok  la grieta · ${row.subcategory}: ${items.length} filas (antes: "${row.name}" ${row.price ?? ''})`);
  }
  // Orden final de esas dos categorías: subcategorías y productos en el orden del Figma
  const seq = Object.entries(GRIETA).flatMap(([sub, items]) => items.map(([name]) => `${sub}|${name}`));
  const cur = (await db.select().from(I).where(eq(I.restaurant, 'lagrieta'))).filter(r => seq.includes(`${r.subcategory}|${r.name}`));
  if (cur.length) {
    const base = Math.min(...cur.map(r => r.order));
    for (const r of cur) await db.update(I).set({ order: base + seq.indexOf(`${r.subcategory}|${r.name}`) }).where(eq(I.id, r.id));
    console.log(`ok  la grieta · orden de ${cur.length} filas (desde ${base})`);
  }
  process.exit(0);
})();
