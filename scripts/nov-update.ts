// Ajustes "ENTREGA KIMSA NOVIEMBRE" (planilla Revisión PWA 11.10.26) — estructura y textos.
// Migración dirigida e idempotente sobre info_pages: NO reemplaza la tabla completa,
// solo toca los bloques afectados (preserva lo que el hotel haya editado en el admin).
import './_env';
import { writeFileSync, mkdirSync } from 'fs';
import { resolve } from 'path';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../lib/db/index';
import { infoPages, restaurantItems, restaurantSchedules } from '../lib/db/schema';

type Row = typeof infoPages.$inferInsert;
const T = infoPages;

async function upsert(r: Row & { matchContent?: boolean }) {
  // Clave: página + tipo + título (los links también por título)
  const found = await db.select().from(T).where(and(eq(T.page, r.page), eq(T.block, r.block ?? 'text'), r.title == null ? eq(T.title, '') : eq(T.title, r.title)));
  const { matchContent: _m, ...vals } = r;
  if (found.length) await db.update(T).set(vals).where(eq(T.id, found[0].id));
  else await db.insert(T).values(vals);
}
// Inserta solo si no existe (no pisa textos ya editados por el hotel)
async function upsertNew(r: Row) {
  const found = await db.select().from(T).where(and(eq(T.page, r.page), eq(T.title, r.title ?? '')));
  if (!found.length) await db.insert(T).values(r);
}
async function replacePage(page: string, pageTitle: string, blocks: Omit<Row, 'page' | 'pageTitle'>[]) {
  await db.delete(T).where(eq(T.page, page));
  await db.insert(T).values(blocks.map(b => ({ ...b, page, pageTitle })));
}
const setTitle = (page: string, pageTitle: string) => db.update(T).set({ pageTitle }).where(eq(T.page, page));
const renameLink = (page: string, from: string, to: string) =>
  db.update(T).set({ title: to }).where(and(eq(T.page, page), eq(T.block, 'link'), eq(T.title, from)));
const orderLink = (page: string, href: string, order: number) =>
  db.update(T).set({ order }).where(and(eq(T.page, page), eq(T.block, 'link'), eq(T.content, href)));
const dropLink = (page: string, href: string) =>
  db.delete(T).where(and(eq(T.page, page), eq(T.block, 'link'), eq(T.content, href)));

const HERO = '/images/fig-antes-de-viajar.jpg';

async function main() {
  const before = await db.select().from(T);
  const dir = resolve(__dirname, 'backups');
  mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  writeFileSync(resolve(dir, `info-pages-pre-nov-${stamp}.json`), JSON.stringify({ blocks: before }, null, 2));
  console.log(`Backup: scripts/backups/info-pages-pre-nov-${stamp}.json (${before.length} bloques)`);

  // ── Mi Estadía (obs. 3, 47, 51): Antes de Viajar en posición 1; Tiendas 6; Espacios 7 ──
  await upsert({ page: 'mi-estadia', pageTitle: 'Mi Estadía', block: 'link', title: 'Antes de Viajar', content: '/info/antes-de-viajar', image: HERO, order: 1 });
  await upsert({ page: 'mi-estadia', pageTitle: 'Mi Estadía', block: 'link', title: 'Tiendas', content: '/info/tiendas', image: '/images/fig-idx-tiendas.jpg', order: 6 });
  await upsert({ page: 'mi-estadia', pageTitle: 'Mi Estadía', block: 'link', title: 'Espacios', content: '/info/espacios', image: '/images/fig-hero-espacios.jpg', order: 7 });
  await orderLink('mi-estadia', '/info/check-in', 2);
  await orderLink('mi-estadia', '/info/servicios-incluidos', 3);
  await orderLink('mi-estadia', '/info/guarderia', 4);
  await orderLink('mi-estadia', '/habitacion', 5);
  await orderLink('mi-estadia', '/info/uso-llaves', 8);

  // ── Antes de Viajar (obs. 5–11) ──
  await replacePage('antes-de-viajar', 'Antes de Viajar', [
    { block: 'hero', title: 'Imagen de cabecera', content: null, image: HERO, order: 0 },
    { block: 'link', title: '¿Cómo Llegar?', content: '/info/como-llegar', image: HERO, order: 1 },
    { block: 'link', title: '¿Qué debo empacar?', content: '/info/que-empacar', image: HERO, order: 2 },
  ]);
  await replacePage('como-llegar', '¿Cómo llegar?', [
    { block: 'hero', title: 'Imagen de cabecera', content: null, image: HERO, order: 0 },
    { block: 'section', title: '¿Cómo Llegar?', content: '', order: 1 },
    { block: 'text', title: 'En avión desde Santiago', content: '1. Avión a Concepción, 50 minutos.\n2. Transfer Concepción al Hotel, 2 horas y 30 minutos.', order: 2 },
    { block: 'text', title: 'En Auto desde Santiago', content: '1. Auto vía Ruta 5 Sur hasta Chillán, 4 horas (400 km).\n2. Vía ruta N° 55 en km 80, 1 hora 15 minutos.', order: 3 },
    { block: 'text', title: 'En Tren desde Santiago', content: '1. De Estación Central a Estación Chillán, 5 horas.\n2. Transfer al Hotel, 1 hora.', order: 4 },
    { block: 'text', title: 'Seguridad en la Ruta:', content: 'Por las condiciones de la montaña, es obligatorio el uso de cadenas en tu vehículo para garantizar un trayecto seguro hacia el hotel.', order: 5 },
    // Obs. 9: botón "Plan de Invierno" — abre la infografía entregada en el Excel de revisión
    { block: 'section', title: 'Plan de Invierno', content: 'Descarga y revisa la planificación de la SEREMI para tener un trayecto seguro hasta el hotel.', order: 6 },
    { block: 'button', title: 'Plan de Invierno', content: '/images/plan-invierno-2026.jpg', order: 7 },
  ]);
  await replacePage('que-empacar', '¿Qué debo empacar?', [
    { block: 'hero', title: 'Imagen de cabecera', content: null, image: HERO, order: 0 },
    { block: 'intro', title: null, content: 'El clima de montaña es tan dinámico como el paisaje. Para que aproveches cada momento, te compartimos algunas recomendaciones.', order: 1 },
    { block: 'text', title: 'Temperaturas Según la Época del Año', content: '- Verano (diciembre – febrero) Temperaturas entre 18 °C y 30 °C, cielos despejados y baja probabilidad de lluvias. La época ideal para senderismo, cicloturismo y paseos por el valle.\n\n- Primavera y Otoño (marzo – abril / octubre – noviembre) Temperaturas entre 12 °C y 20 °C con lluvias moderadas. El bosque se transforma ofreciendo colores y sensaciones únicas.\n\n- Invierno (junio – agosto) Temperaturas entre 0 °C y 15 °C con frecuentes nevadas. La temporada perfecta para esquí y actividades en la nieve.', order: 2 },
    { block: 'text', title: 'Ropa Recomendada', content: 'Para disfrutar del hotel y de las actividades al aire libre te recomendamos traer ropa que pueda usarse en capas y así, adaptarte fácilmente a los cambios de temperatura.\n- Primera Capa: Ropa interior térmica de secado rápido.\n- Segunda Capa: Ropa para mantenerse abrigado.\n- Tercera Capa: Chaqueta y pantalón cortaviento e impermeable.\n\nTambién incluye en tu maleta:\n- Traje de Baño\n- Sandalias\n- Zapatos de trekking cómodos (evitar zapatillas de running).\n\nAccesorios:\n- Gorro para el sol y gorro de abrigo\n- Guantes impermeables y cortaviento\n- Cuello tipo buff o bandana\n- Anteojos con filtro UV\n- Bloqueador solar y protector labial\n- Repelente de insectos\n- Botella de agua recargable\n- Mochila pequeña', order: 3 },
    { block: 'text', title: 'Medicamentos', content: 'Si utilizas alguna medicación, recuerda traerla. No hay farmacias en los alrededores del hotel.', order: 4 },
  ]);

  // ── Ski → Recomendaciones en posición 1 (obs. 4, 36) ──
  await replacePage('recomendaciones', 'Recomendaciones', [
    { block: 'hero', title: 'Imagen de cabecera', content: null, image: '/images/fig-hero-recomendaciones.jpg', order: 0 },
    { block: 'intro', title: null, content: 'Saca el máximo provecho a tu estadía siguiendo estas recomendaciones:', order: 1 },
    { block: 'text', title: 'Disfruta los Espacios del Hotel', content: 'Espacios pensados para toda la familia, salones, áreas de descanso y actividades recreativas para complementar tu experiencia.', order: 2 },
    { block: 'text', title: 'Prepárate para el clima', content: '- Viste en capas con ropa térmica e impermeable. Utiliza guantes, gorro, lentes de sol y protector solar.\n\n- Prefiere calzado antideslizante para caminar sobre nieve o hielo.\n\n- Lleva traje de baño y sandalias para disfrutar de las piscinas y termas.', order: 3 },
    { block: 'text', title: 'Equipamiento', content: 'En el hotel disponemos de un servicio de arriendo de equipos de ski y snowboard, por lo que no es estrictamente necesario traer los tuyos.', order: 4 },
    { block: 'text', title: 'Disfruta la montaña', content: 'Aprovecha el acceso a las canchas de ski y snowboard. También, puedes reservar actividades como motos de nieve, caminatas con raquetas o heli-ski (para esquiadores con experiencia).', order: 5 },
    { block: 'text', title: 'Relájate después de la aventura', content: 'Recupera energías en las piscinas temperadas o disfruta de un masaje y tratamientos disponibles en el spa, ideales para descansar después de un día en la nieve.', order: 6 },
    { block: 'text', title: 'Vive la experiencia gastronómica', content: 'Comienza el día con un desayuno buffet y finalízalo con una cena que destaca por su variedad y cocina en vivo. Durante la tarde-noche, el bar con chimenea es el lugar perfecto para compartir y relajarse.', order: 7 },
    { block: 'text', title: '', content: 'Si necesitas más información, nuestro equipo de front desk estará encantado de ayudarte.', order: 8 },
  ]);
  await upsert({ page: 'ski', pageTitle: 'Ski', block: 'link', title: 'Recomendaciones', content: '/info/recomendaciones', image: '/images/fig-hero-recomendaciones.jpg', order: 1 });
  await orderLink('ski', '/ski-rental', 2);
  await orderLink('ski', '/info/guarda-ski', 3);
  await orderLink('ski', '/info/clases-ski', 4);
  await orderLink('ski', '/actividades?cat=Centro%20de%20Ski', 5);

  // ── Páginas antiguas (obs. 4–7): Programa del Viajero / Plan de Invierno / Preparativos ──
  await db.delete(T).where(inArray(T.page, ['programa-viajero', 'plan-invierno', 'preparativos']));
  for (const href of ['/info/programa-viajero', '/info/plan-invierno', '/info/preparativos']) await dropLink('check-in', href);

  // ── Información General (obs. 46, 47, 51, 52) ──
  await dropLink('informacion-general', '/info/tiendas');
  await dropLink('informacion-general', '/info/espacios');
  await renameLink('informacion-general', 'Reglamento & Políticas del Hotel', 'Políticas del Hotel');
  await orderLink('informacion-general', '/info/reglamento', 1);
  await orderLink('informacion-general', '/info/politicas-reserva', 2);
  await setTitle('reglamento', 'Reglamentos & Políticas del Hotel'); // cabecera como en el Figma (el acceso del menú sigue siendo "Políticas del Hotel")

  // ── Tiendas (obs. 49, 50) ──
  await renameLink('tiendas', 'Venta en Recepción', 'Kiosko Recepción');
  await setTitle('venta-recepcion', 'Kiosko Recepción');
  await renameLink('tiendas', 'Artículos Spa', 'Boutique Spa');
  await setTitle('articulos-spa', 'Boutique Spa');

  // ── Bienestar (obs. 29, 30) ──
  await setTitle('sala-yoga', 'Sala de Yoga & Meditación');
  await renameLink('ui-spa-submenu', 'Sala de Yoga y Meditación', 'Sala de Yoga & Meditación');
  await orderLink('ui-bienestar', '/info/piscinas', 3);
  await orderLink('ui-bienestar', '/wellness/gimnasio', 4);
  await orderLink('ui-bienestar', '/info/piscinas', 3);

  // ── Textos eliminados (obs. 37, 42) y nuevo texto de Experiencias (obs. 34) ──
  await db.update(T).set({ content: '' }).where(and(eq(T.page, 'ui-ski-rental'), eq(T.title, 'Advertencia')));
  await db.update(T).set({ content: '' }).where(and(eq(T.page, 'ui-centro-ski'), eq(T.title, 'Nota mesón')));
  // (dic. 2026) El Figma final no lleva este texto: el bloque existe pero vacío; no se vuelve a escribir.
  await upsertNew({ page: 'ui-actividades', pageTitle: 'Actividades (textos de la pantalla)', block: 'text', title: 'Intro general', content: '', order: 2 });

  // ══ Restaurantes (obs. 15–27) ══
  const R = 'Restaurantes (textos)';
  const rt = (title: string, content: string, order: number) => upsertNew({ page: 'ui-restaurantes', pageTitle: R, block: 'text', title, content, order });
  await rt('Intro — arboleda', 'Ambiente con identidad propia, servicio atento y dedicado, más una propuesta gastronómica variada que destaca por el sabor y la frescura de sus ingredientes, hacen de Arboleda el lugar ideal para conocer sabores nuevos.\n\nDependiendo de la temporada podrás encontrar una propuesta a la carta o buffet.', 6);
  await rt('Intro — la-grieta', 'Coctelería de autor y gastronomía que celebra los clásicos con un toque gourmet, en un ambiente distendido que invita a compartir con amigos y en familia.', 7);
  await rt('Intro — muffin', 'Calidez, atención genuina y simplemente un buen café. En Muffin creamos el spot ideal para las tardes en Termas Chillán. Café + Clásicos de la Pastelería.', 8);
  await rt('Título comida — arboleda', 'Comida', 9);
  await rt('Buffet — nombre del botón', 'Buffet', 10);
  await rt('Carta — nombre del botón', 'Carta', 11);
  await rt('No disponible — título', 'No Disponible', 12);
  await rt('Buffet — texto no disponible', 'El Buffet no se encuentra disponible. Consulta la carta del restaurant.', 13);
  await rt('Carta — texto no disponible', 'La carta no se encuentra disponible.', 14);

  // Buffet de Arboleda: la temática del día es un bloque "card" (título + imagen).
  // Activo = se muestra; sin temáticas activas = "No Disponible".
  const buffet = await db.select().from(T).where(eq(T.page, 'ui-arboleda-buffet'));
  if (!buffet.length) await db.insert(T).values([
    { page: 'ui-arboleda-buffet', pageTitle: 'Arboleda — Buffet', block: 'text', title: 'Título', content: 'Temática de Hoy', order: 1 },
    { page: 'ui-arboleda-buffet', pageTitle: 'Arboleda — Buffet', block: 'card', title: 'Francia', content: '', image: '/images/fig-buffet-tematica.jpg', order: 2 },
  ]);

  // Carta de Arboleda: los platos del antiguo "Menú del día" pasan a la categoría "Carta"
  await db.update(restaurantItems).set({ category: 'Carta' }).where(and(eq(restaurantItems.restaurant, 'arboleda'), eq(restaurantItems.category, 'Menú del día')));

  // Muffin: "Pastelería & Helados" y orden Calientes → Frías → Pastelería & Helados → Kiosko
  await db.update(restaurantItems).set({ subcategory: 'Pastelería & Helados' }).where(and(eq(restaurantItems.restaurant, 'muffin'), eq(restaurantItems.subcategory, 'Pastelería')));
  const subOrder = ['Bebidas Calientes', 'Bebidas Frías', 'Pastelería & Helados', 'Kiosko Muffin'];
  for (let i = 0; i < subOrder.length; i++) {
    await db.update(restaurantItems)
      .set({ order: sql`${(i + 1) * 1000} + (${restaurantItems.order} % 1000)` })
      .where(and(eq(restaurantItems.restaurant, 'muffin'), eq(restaurantItems.subcategory, subOrder[i])));
  }

  // Horarios de La Grieta y Muffin (solo si no tienen)
  for (const [rest, info] of [['lagrieta', 'Horario General: de 12:00 a 24:00'], ['muffin', 'Horario General: de 10:20 a 18:30']] as const) {
    const has = await db.select().from(restaurantSchedules).where(eq(restaurantSchedules.restaurant, rest));
    if (!has.length) await db.insert(restaurantSchedules).values({ restaurant: rest, info });
  }

  // ══ Interruptores (obs. 32, 33, 38–45): bloque "switch" activo = se muestra solo el aviso ══
  const sw = (page: string, pageTitle: string, title: string, content: string, active: boolean) =>
    upsertNew({ page, pageTitle, block: 'switch', title, content, active, order: 90 });
  const SKI_MSG = 'Servicio disponible sólo en temporada de ski.';
  const pt = async (page: string, fb: string) => (await db.select().from(T).where(eq(T.page, page)))[0]?.pageTitle ?? fb;
  await sw('ui-ski-rental', await pt('ui-ski-rental', 'Ski Rental (textos)'), 'Aviso fuera de temporada', SKI_MSG, true);
  await sw('ui-centro-ski', await pt('ui-centro-ski', 'Centro de Ski (textos)'), 'Aviso fuera de temporada', SKI_MSG, true);
  await sw('guarda-ski', await pt('guarda-ski', 'Guarda Ski'), 'Aviso fuera de temporada', SKI_MSG, true);
  await sw('clases-ski', await pt('clases-ski', 'Clases de Ski y Snowboard'), 'Aviso fuera de temporada', SKI_MSG, true);
  await sw('ui-actividades', await pt('ui-actividades', 'Actividades (textos de la pantalla)'), 'Aviso actividades no disponibles', 'Conoce las actividades disponibles consultando en el mesón de experiencias.', true);
  await sw('ui-gimnasio', await pt('ui-gimnasio', 'Gimnasio (textos)'), 'Aviso sin actividades', 'No hay Actividades Disponibles', true);
  await upsertNew({ page: 'ui-gimnasio', pageTitle: await pt('ui-gimnasio', 'Gimnasio (textos)'), block: 'text', title: 'Título sin actividades', content: 'Actividades', order: 5 });

  // Centro de Ski (obs. 43, 44): botón Mapa de Pistas (URL por definir → oculto mientras esté vacío)
  const CS = await pt('ui-centro-ski', 'Centro de Ski (textos)');
  await upsertNew({ page: 'ui-centro-ski', pageTitle: CS, block: 'text', title: 'Mapa texto', content: 'Mapa de Pistas', order: 6 });
  await upsertNew({ page: 'ui-centro-ski', pageTitle: CS, block: 'text', title: 'Mapa URL', content: '', order: 7 });
  await db.update(T).set({ content: 'Reporte de Pistas y Andariveles' }).where(and(eq(T.page, 'ui-centro-ski'), eq(T.title, 'Reporte texto'), eq(T.content, 'Reporte de Andariveles y Pistas')));

  // Nombres (Figma nov.): Guardería de Niños, Alunco Spa
  await renameLink('mi-estadia', 'Guardería', 'Guardería de Niños');
  await renameLink('ui-bienestar', 'Spa Alunco', 'Alunco Spa');
  await upsertNew({ page: 'ui-actividades', pageTitle: await pt('ui-actividades', 'Actividades'), block: 'text', title: 'Título Cuidado del Entorno', content: 'Cuidado del Entorno', order: 7 });

  // Home (Figma nov.): "Encuentra la información que necesites aquí" (solo si sigue el texto anterior)
  await db.update(T).set({ content: 'Encuentra la información\nque necesites aquí' }).where(and(eq(T.page, 'ui-home'), eq(T.title, 'Título bienvenida'), eq(T.content, 'Encuentra toda la información\nque necesites aquí')));

  await db.update(T).set({ content: 'Próximos Eventos' }).where(and(eq(T.page, 'ui-home'), eq(T.title, 'Título eventos'), eq(T.content, 'Próximos eventos')));
  // Home — tarjeta de alertas del Figma ("No Hay Alertas / Todo está en orden." y "Alertas Activas")
  await db.update(T).set({ content: 'No Hay Alertas' }).where(and(eq(T.page, 'ui-home'), eq(T.title, 'Sin alertas'), eq(T.content, 'No hay Alertas')));
  await upsertNew({ page: 'ui-home', pageTitle: 'Home (accesos rápidos y emergencia)', block: 'text', title: 'Sin alertas — detalle', content: 'Todo está en orden.', order: 21 });
  await upsertNew({ page: 'ui-home', pageTitle: 'Home (accesos rápidos y emergencia)', block: 'text', title: 'Alertas activas', content: 'Alertas Activas', order: 22 });
  await upsertNew({ page: 'ui-home', pageTitle: 'Home (accesos rápidos y emergencia)', block: 'text', title: 'Alertas activas — detalle', content: 'Presiona aquí para ver las alertas.', order: 23 });

  // ══ Piscinas y Gimnasio (Figma nov.): trato de "tú" y reglamento del gimnasio (obs. 32, 54) ══
  const POOL = [
    'Para mantener el agua en óptimas condiciones, toma una ducha antes de ingresar al agua.',
    'Deposita los desechos en los contenedores correspondientes.',
    'La piscina no cuenta con servicio de salvavidas permanente.',
    'Siempre sigue y respeta las instrucciones del personal del hotel.',
    'El uso de gorro de baño es obligatorio para todos.',
    'Si tienes alguna herida, vendaje o apósito, por favor evita entrar al agua.',
    'Se requiere traje de baño adecuado. No se permite el uso de ropa de calle o calzado en el área inmediata de nado.',
    'El uso de pañales especiales para piscina es obligatorio para bebés y niños pequeños. Por favor, dirígete al baño y revisa el estado de los pañales al menos cada 30 minutos.',
    'Los niños deben estar acompañados por un adulto responsable en todo momento.',
    'Está prohibido correr, realizar clavados o saltos acrobáticos.',
    'Nuestra piscina es un espacio de descanso. Evita gritos, altavoces externos o juegos bruscos que puedan incomodar a otros huéspedes.',
    'No se permite fumar ni consumir alimentos o bebidas (incluyendo alcohol) en ningún lugar del recinto. El consumo de drogas está terminantemente prohibido.',
    'No se permiten botellas, vasos o cualquier objeto de vidrio en el área de la piscina.',
    'Se prohíbe reservar reposeras con toallas u objetos personales. Si una reposera permanece desocupada por más de 1 hora, el personal tiene autorización para retirar los objetos personales.',
  ];
  await db.update(T).set({ content: 'Puedes disfrutar de la piscina todos los días de 09:00 a 20:00 hrs.' }).where(and(eq(T.page, 'piscinas'), eq(T.block, 'text'), eq(T.title, 'Horarios de Atención:')));
  await db.update(T).set({ content: 'Para que tu experiencia de descanso sea placentera y segura, sigue las siguientes reglas:' }).where(and(eq(T.page, 'piscinas'), eq(T.block, 'section')));
  await db.update(T).set({ content: POOL.join('\n') }).where(and(eq(T.page, 'piscinas'), eq(T.block, 'list')));

  const GYM = [
    'El gimnasio es de uso exclusivo para huéspedes alojados en el hotel.',
    'El acceso individual al gimnasio está reservado para mayores de 16 años. Los jóvenes de entre 12 y 15 años son bienvenidos siempre que entrenen acompañados por un adulto responsable. Por su seguridad, los menores de 12 años no tienen permitido el uso de las instalaciones.',
    'Por tu seguridad, te sugerimos consultar con tu médico antes de iniciar tu rutina si estás embarazada, bajo tratamiento médico o tienes alguna condición cardíaca, respiratoria o de presión.',
    'Ayúdanos a mantener este espacio impecable depositando los desechos en los contenedores correspondientes.',
    'Para mantener el área limpia y segura no se permite fumar ni consumir alimentos o bebidas (incluyendo alcohol) en ningún lugar del recinto. El consumo de drogas está terminantemente prohibido.',
    'Por tu seguridad, no se permiten botellas, vasos o cualquier objeto de vidrio en el recinto.',
    'Utiliza los equipos según sus instrucciones. Si no conoces alguno, con gusto te ayudaremos.',
    'Ante cualquier malestar, lesión o equipo dañado, avisa de inmediato a nuestro staff.',
    'Utiliza ropa deportiva y zapatillas cerradas en todo momento. No se permite entrenar descalzo, con sandalias, jeans ni traje de baño mojado.',
    'Por cortesía hacia el siguiente huésped, devuelve pesas y accesorios a su lugar y limpia el equipo después de usarlo. Gracias por mantener el orden y la higiene del lugar.',
    'Mantén tu celular en silencio, evita llamadas y usa audífonos para escuchar música.',
    'El hotel se reserva el derecho de solicitar el retiro del gimnasio a quien no respete este reglamento o ponga en riesgo su seguridad o la de otros huéspedes.',
    '¡Que disfrutes tu entrenamiento!',
  ];
  const GP = await pt('ui-gimnasio', 'Gimnasio (textos)');
  await upsertNew({ page: 'ui-gimnasio', pageTitle: GP, block: 'text', title: 'Título reglamento', content: 'Reglamento de Higiene y Seguridad', order: 10 });
  await upsertNew({ page: 'ui-gimnasio', pageTitle: GP, block: 'text', title: 'Reglamento — intro', content: 'Puedes disfrutar del gimnasio durante todo el día y para que tu experiencia sea placentera y segura, por favor sigue las siguientes reglas:', order: 11 });
  await upsertNew({ page: 'ui-gimnasio', pageTitle: GP, block: 'list', title: 'Reglamento — puntos', content: GYM.join('\n'), order: 12 });
  await db.update(T).set({ content: 'Actividades' }).where(and(eq(T.page, 'ui-gimnasio'), eq(T.title, 'Título sección'), eq(T.content, 'Fitness y Clases')));

  // ══ Trato de "tú" (obs. 54) — textos del Figma nov. ══
  const setC = (page: string, where: ReturnType<typeof eq>, content: string) => db.update(T).set({ content }).where(and(eq(T.page, page), where));
  const rep = (page: string, from: string, to: string) => db.execute(sql`update info_pages set content = replace(content, ${from}, ${to}) where page = ${page}`);
  await setC('servicios-incluidos', eq(T.title, 'Traslados'), 'El hotel no cuenta con servicio de traslado propio.\n\nEn caso de que necesites gestionar tu salida, te recomendamos acercarte con al menos 24 hrs de anticipación al front desk, donde te podremos ayudar a gestionar el servicio de traslado.\n\n(*) En caso de requerir servicios adicionales (sillas de bebé o alzadores) es importante verificarlo directamente con la empresa de transporte, pues podría tener un costo adicional, sujeto a disponibilidad.');
  await setC('venta-recepcion', eq(T.block, 'intro'), 'Para tu comodidad, en la Recepción del Hotel podrás encontrar a la venta artículos esenciales:');
  await setC('articulos-spa', eq(T.block, 'intro'), 'Descubre una exclusiva selección de productos de aromaterapia, disponibles para tu compra en la recepción de nuestro Spa Alunco y lleva la experiencia de bienestar a tu hogar:');
  await rep('backcountry-store', 'Le invitamos a visitarnos y encontrar todo lo necesario para complementar su experiencia', 'Te invitamos a visitarnos y encontrar todo lo necesario para complementar tu experiencia');
  await setC('guarda-ski', eq(T.block, 'text'), 'Para que disfrutes al máximo tu experiencia en la montaña, ponemos a tu disposición nuestro servicio de Guarda Ski, **desde las 8:30 hasta las 18:00 hrs.**\n\nDisponemos de espacios designados por número de habitación para asegurar el almacenamiento seguro de tu equipo de ski, snowboard y bastones.\n\n**RECOMENDACIÓN:** Guarda casco, antiparras y accesorios en tu habitación y evita dejarlos en el Guarda Ski.');
  await setC('circuitos-hidrotermales', eq(T.title, 'Recomendaciones'), 'Bebe abundante agua y descansa cada vez que lo necesites.\n\nPresta atención a las señales del cuerpo, no te sobre exijas y evita permanecer en el sauna más de lo recomendado.\n\nSi experimentas mareos, cansancio extremo u otros síntomas, detén el circuito y solicita asistencia al personal del Spa.\n\nEvita realizar más de un circuito por día para disfrutar a pleno de los beneficios.');
  await setC('circuitos-hidrotermales', eq(T.title, 'Contraindicaciones'), 'Si tienes presión arterial alta, enfermedades cardiovasculares, cirugías recientes u otra condición médica, la exposición a altas o bajas temperaturas podrían agravar la condición. Consulta con tu médico antes de realizar los circuitos.\n\nNo se recomienda realizar los circuitos a personas embarazadas o bajo los efectos del alcohol o drogas.\n\nToma una ducha antes de comenzar los circuitos para eliminar lociones, cremas y toxinas.');
  await rep('circuitos-hidrotermales', 'Le sugerimos', 'Te sugerimos');
  await db.update(T).set({ content: 'Para que disfrutes al máximo tu experiencia en la montaña, ponemos a tu disposición nuestro servicio de Ski Rental, desde las 8:30 hasta las 18:00 hrs.\n\nReserva tu equipo con anticipación, idealmente el día previo a su uso, para asegurar tallas, modelos y accesorios requeridos.' })
    .where(and(eq(T.page, 'ui-ski-rental'), eq(T.title, 'Intro'), sql`${T.content} like 'Para que disfrute al máximo su experiencia%'`));

  // Clases de Ski (Figma nov.): Escuela de Ski → Zona de Debutantes → Recomendaciones; botones cortos. Conserva URLs e interruptor.
  const cl = await db.select().from(T).where(eq(T.page, 'clases-ski'));
  const url = (i: number, fb: string) => cl.filter(b => b.block === 'button')[i]?.content || fb;
  const clSw = cl.find(b => b.block === 'switch');
  await replacePage('clases-ski', 'Clases de Ski y Snowboard', [
    { block: 'hero', title: 'Imagen de cabecera', content: null, image: cl.find(b => b.block === 'hero')?.image ?? '/images/fig-hero-clases-ski.jpg', order: 0 },
    { block: 'section', title: 'Escuela de Ski', content: 'Estimado huésped, si estás interesado en tomar clases de ski o snowboard durante tu estadía, estas pueden agendarse directamente con la Escuela de Ski Nevados de Chillán de forma online o presencial en Plaza Otto.\n\nEl valor de las clases varía según la duración de la sesión y la cantidad de participantes. Es importante tener presente que las clases no incluyen equipo ni ticket y se dividen en categoría de niños (6-12 años) y Adultos (desde 12 años).\n\nPara tu comodidad, en nuestro Guarda Ski podrás encontrar un mesón de reserva de clases desde las 9.00 hasta las 15.30 hrs.\n\nSi realizas la reserva de forma online es importante que indiques en las observaciones que el punto de encuentro e inicio de la clase sea en Hotel Termas Chillán, de lo contrario se asumirá que la clase iniciará y terminará en Plaza Otto y deberás gestionar el traslado de forma particular.\n\nPara conocer valores te invitamos a visitar:', order: 1 },
    { block: 'button', title: 'Escuela de Ski', content: url(0, 'https://www.nevadosdechillan.com/escuela'), order: 2 },
    { block: 'section', title: 'Zona de Debutantes', content: 'En la Base Tata (a 500 mts desde el Hotel) también podrás encontrar la "Zona Debutantes", ideal para agendar clases de niños y principiantes. Ofrecen paquetes de Clase+Equipo.\n\nTe invitamos a visitar el siguiente link para mayor información:', order: 3 },
    { block: 'button', title: 'Zona de Debutantes', content: url(1, 'https://issuu.com/nevadosdechillan/docs/zona_debutantes_prod'), order: 4 },
    { block: 'section', title: 'Recomendaciones', content: '', order: 5 },
    { block: 'list', title: null, content: 'Reserva con anticipación.\nSi necesitas equipo, gestiona el arriendo al menos 2 hrs antes del inicio de tu clase.\nUtiliza ropa adecuada y protección solar.\nPreséntate 15 minutos antes del inicio de la clase.', order: 6 },
    { block: 'text', title: '', content: 'Si necesitas más información o asistencia para realizar tu reserva, nuestro equipo de Recepción estará encantado de ayudarte.', order: 7 },
    { block: 'switch', title: 'Aviso fuera de temporada', content: clSw?.content ?? SKI_MSG, active: clSw?.active ?? true, order: 90 },
  ]);

  // ══ Lectura directa del Figma 19.11 (dic. 2026): textos que no coincidían ══
  // Check-In y Check-Out: Horarios / Early Check-In / Al Llegar / Late Check-Out / Al Salir (sin link a Estacionamientos)
  const ciHero = (await db.select().from(T).where(and(eq(T.page, 'check-in'), eq(T.block, 'hero'))))[0];
  await replacePage('check-in', 'Check-In y Check-Out', [
    { block: 'hero', title: 'Imagen de cabecera', content: null, image: ciHero?.image ?? '/images/fig-check-in.jpg', order: 0 },
    { block: 'text', title: 'Horarios', content: '**Check-in:** desde las 16:00 hrs.\n**Check-out:** hasta las 12:00 hrs.', order: 1 },
    { block: 'divider', title: null, content: null, order: 2 },
    { block: 'text', title: 'Early Check-In (Si llegas antes)', content: 'Te recomendamos que llegues siempre cerca del horario de check in. Si llegas antes, puedes dejar tu equipaje en Guarda Maletas.\nEl equipo hará lo posible para tener tu habitación lista, sin embargo el compromiso es tenerla para las 16 h.\nSi quieres garantizar tu early check in comunícate con nuestro departamento de Reservas.', order: 3 },
    { block: 'text', title: 'Al Llegar', content: '- Tu reserva debe estar pagada en su totalidad.\n- Te pediremos una tarjeta de crédito como garantía: se retienen $400.000 por habitación, que se liberan al hacer el check-out si no hay cargos pendientes.\n- Todos los huéspedes están obligados a presentar documento de identidad o pasaporte.\n- **Contamos con estacionamiento en el Nivel -1 del Edificio Conference**, con accesibilidad y espacios aptos para electromovilidad.', order: 4 },
    { block: 'text', title: 'Late Check-Out (Si te vas más tarde)', content: 'Te pedimos por favor respetar el horario de check out. Si te vas más tarde, puedes solicitar Late Check-Out en Recepción con al menos 24 hrs de anticipación.\n- Salida entre las 12:00 y las 16:00 hrs.: 50% de la tarifa diaria por persona, con almuerzo incluido.\n- Salida después de las 16:00 hrs.: 100% de la tarifa diaria por persona.\nSujeto a Disponibilidad.', order: 5 },
    { block: 'text', title: 'Al Salir', content: '- Recuerda que puedes pagar los consumos pendientes la noche anterior y ahorrar tiempo el día de tu check-out.\n- Pasa por Recepción para devolver las tarjetas de habitación y de Alunco Spa.\n- Recuerda revisar la caja de seguridad y verificar que tienes tu documentación y elementos importantes contigo.\n- El hotel no cuenta con servicio de traslado propio. En caso de que necesites gestionar un traslado, te recomendamos acercarte con al menos 24 hs de anticipación al front desk donde te podremos ayudar a gestionar el servicio.\n- Si necesitas servicios adicionales tales como sillas de bebé o alzadores, es importante verificarlo directamente con la empresa de transporte, pues podría tener un costo adicional y estar sujeto a disponibilidad.', order: 6 },
  ]);

  // Uso de Llaves y Cerraduras: texto del Figma (antes "Contenido pendiente de definir.")
  await db.update(T).set({ block: 'intro', title: null, content: 'Las llaves se activan por proximidad y sólo abren la habitación para las que fueron configuradas.\nSi tienes un inconveniente, por favor dirígete a Recepción.\n\nPor cuestiones de seguridad, te solicitaremos que te identifiques a través de una serie de preguntas de control antes de generar una nueva llave.' })
    .where(and(eq(T.page, 'uso-llaves'), eq(T.content, 'Contenido pendiente de definir.')));

  // Guardería: "Reglamento" sin bajada y cada norma con su título (Poltawski 20 en el Figma)
  await db.update(T).set({ content: '' }).where(and(eq(T.page, 'guarderia'), eq(T.block, 'section'), eq(T.title, 'Reglamento')));
  for (const g of await db.select().from(T).where(and(eq(T.page, 'guarderia'), eq(T.block, 'text')))) {
    const m = (g.content ?? '').match(/^\*\*(\d\. [^*]+)\*\*\n([\s\S]+)$/);
    if (m && !g.title) await db.update(T).set({ title: m[1], content: m[2] }).where(eq(T.id, g.id));
  }

  // Guardería: normas 2, 5 y 6 con viñetas y 3 en dos líneas, como el Figma
  const GUARD: Record<string, string> = {
    '2. Ingreso y retiro': '- Siempre con un adulto responsable. Se debe firmar ingreso y entregar información actualizada (salud, alergias, contacto).\n- Mantener teléfono disponible ante emergencias. Ante cualquier situación, el equipo contactará al adulto registrado.',
    '3. Bienestar': 'La permanencia debe ser voluntaria.\nNo se permite consumo de alimentos dentro del recinto.', // el Figma lo parte en dos líneas
    '5. Uso de espacios y materiales': '- Juguetes permanecen en la guardería (solo se llevan manualidades).\n- Espacios y mobiliario son de uso preferente de los niños/as.\n- Adultos pueden acompañar en zonas habilitadas.',
    '6. Convivencia': '- Caminar dentro del espacio y jugar de forma respetuosa.\n- Cuidar y ordenar materiales.\n- Respetar a otros niños/as, especialmente a los más pequeños.\n- Usar juegos y estructuras de forma segura.',
  };
  for (const [title, content] of Object.entries(GUARD))
    await db.update(T).set({ content }).where(and(eq(T.page, 'guarderia'), eq(T.block, 'text'), eq(T.title, title)));

  // Reglamento → "Generalidades": cada punto numerado pasa a ser un bloque con título (Poltawski 20 en el Figma)
  {
    const all = (await db.select().from(T).where(eq(T.page, 'reglamento'))).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const big = all.find(r => r.block === 'text' && !r.title && /^\*\*1\. /.test(r.content ?? ''));
    if (big) {
      const parts = (big.content ?? '').split(/\n*\*\*(\d\. [^*]+)\*\*\n/).filter(x => x.trim());
      const names = ['1. Datos Reserva', '2. Monto de la Reserva', '3. Obligaciones al Ingreso', '4. Horarios', '5. Obligación al Egreso', '6. Formas de Pago', '7. Prohibiciones'];
      const n = parts.length / 2;
      for (const r of all) if ((r.order ?? 0) > (big.order ?? 0)) await db.update(T).set({ order: (r.order ?? 0) + n - 1 }).where(eq(T.id, r.id));
      await db.delete(T).where(eq(T.id, big.id));
      for (let i = 0; i < n; i++)
        await db.insert(T).values({ page: 'reglamento', pageTitle: big.pageTitle, block: 'text', title: names[i] ?? parts[2 * i].replace(/\.$/, ''), content: parts[2 * i + 1].trim(), order: (big.order ?? 0) + i });
    }
  }

  // La Grieta: la carta de bebidas se llama "Bebidas con y sin Alcohol" en el Figma
  await db.update(restaurantItems).set({ category: 'Bebidas con y sin Alcohol' }).where(and(eq(restaurantItems.restaurant, 'lagrieta'), eq(restaurantItems.category, 'Otras Bebidas')));

  // Sala de Yoga: nombre unificado en las tarjetas
  await db.execute(sql`update info_pages set content = replace(content, '@Sala de Yoga & Meditaciones', '@Sala de Yoga & Meditación') where page = 'sala-yoga'`);

  // Emergencia: filete entre la introducción y los teléfonos (Figma)
  if (!(await db.select().from(T).where(and(eq(T.page, 'emergencias'), eq(T.block, 'divider')))).length) {
    await db.execute(sql`update info_pages set "order" = "order" + 1 where page = 'emergencias' and "order" >= 2`);
    await db.insert(T).values({ page: 'emergencias', pageTitle: 'Emergencia', block: 'divider', title: null, content: null, order: 2 });
  }

  // Fotos según el Figma 19.11 (solo si siguen con la imagen anterior)
  await db.update(T).set({ image: '/images/fig-hero-centro-ski.jpg' }).where(and(eq(T.page, 'ski'), eq(T.block, 'link'), eq(T.title, 'Centro de Ski'), eq(T.image, '/images/fig-hero-ski.jpg')));
  await db.update(T).set({ image: '/images/fig-cat-bienestar.jpg' }).where(and(eq(T.page, 'sala-yoga'), eq(T.block, 'card'), eq(T.image, '/images/spa.jpg')));

  // Obs. 53 y 54: nombres unificados ("Hotel Termas de Chillán", "Arboleda") y trato de tú.
  // No toca el nombre de la red WiFi ("Huéspedes Termas Chillán").
  await db.execute(sql`update info_pages set content = replace(content, 'Hotel Termas Chillán', 'Hotel Termas de Chillán') where content like '%Hotel Termas Chillán%'`);
  await db.execute(sql`update info_pages set content = replace(content, 'en Termas Chillán.', 'en Termas de Chillán.') where content like '%en Termas Chillán.%'`);
  await db.execute(sql`update info_pages set content = replace(content, 'cadenas en su vehículo', 'cadenas en tu vehículo') where page = 'como-llegar'`);
  await db.execute(sql`update room_info set content = replace(content, 'Restaurante La Arboleda', 'Restaurante Arboleda') where content like '%Restaurante La Arboleda%'`);
  await db.execute(sql`update room_info set content = replace(content, 'Controle la temperatura desde la pantalla táctil ubicada en su habitación', 'Controla la temperatura desde la pantalla táctil ubicada en tu habitación') where content like '%Controle la temperatura%'`);

  const after = await db.select().from(T);
  console.log(`Listo: ${before.length} → ${after.length} bloques`);
  process.exit(0);
}
main().catch(e => { console.error('ERROR:', e.message); process.exit(1); });
