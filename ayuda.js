// Ayuda rápida. No es una IA: reconoce palabras y propone ajustes que la app sabe hacer.
// responder(texto, ctx) devuelve { t: respuesta, b: [{ t: texto del botón, a: acción }] }
const llano = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9,.: ]+/g, ' ').replace(/\s+/g, ' ').trim();

const ZONAS = [
  ['hombro', /hombro/, 'el hombro'], ['codo', /codo/, 'el codo'], ['muneca', /muneca|la mano|las manos/, 'la muñeca'],
  ['rodilla', /rodilla/, 'la rodilla'], ['tobillo', /tobillo|\bpie\b|\bpies\b|talon/, 'el tobillo o el pie'],
  ['espalda', /espalda|lumbar|cintura|columna/, 'la espalda'], ['cuello', /cuello|nuca|cervical/, 'el cuello'],
  ['cadera', /cadera|ingle/, 'la cadera'], ['pecho', /pecho/, 'el pecho'], ['biceps', /biceps/, 'el bíceps'],
  ['triceps', /triceps/, 'el tríceps'], ['femoral', /femoral|isquio/, 'el femoral'], ['cuadriceps', /cuadriceps|muslo/, 'el cuádriceps'],
  ['pantorrilla', /pantorrilla|gemelo/, 'la pantorrilla'], ['gluteo', /gluteo|nalga/, 'el glúteo'],
  ['antebrazo', /antebrazo/, 'el antebrazo'], ['abdomen', /abdomen|barriga|estomago|panza/, 'el abdomen'], ['aductor', /aductor|entrepierna/, 'el aductor']
];

function minutosDe(t) {
  if (/tres cuartos de hora/.test(t)) return 45;
  if (/hora y media|1:30/.test(t)) return 90;
  if (/media hora/.test(t)) return 30;
  let m = t.match(/(\d{1,3})\s*(min|m\b)/);
  if (m) return +m[1];
  m = t.match(/(\d)\s*(h\b|hora)/);
  if (m) return +m[1] * 60;
  if (/(una|1) hora/.test(t)) return 60;
  m = t.match(/(?:tengo|quedan|solo)\D{0,12}(\d{2,3})\b/);
  return m ? +m[1] : 0;
}

// ¿Nombró un ejercicio de hoy? Gana la palabra más larga; si no nombró ninguno, es el actual.
function cualEjercicio(t, ctx) {
  let mejor = null, largo = 0;
  for (const it of ctx.items) for (const p of ctx.info(it.id).pal || [])
    if ((' ' + t + ' ').includes(' ' + p) && p.length > largo) { mejor = it; largo = p.length; }
  return mejor || ctx.item;
}

function opcionesCambio(it, ctx) {
  const hoy = ctx.items.map(x => ctx.base(x.id));
  return (ctx.info(it.id).alt || []).filter(id => !hoy.includes(id));
}

const CLAUDE = { t: 'Preguntarle a Claude', a: 'claude' };

function responder(texto, ctx) {
  const t = llano(texto), it = cualEjercicio(t, ctx), n = it ? ctx.info(it.id).n : '';
  const tiene = r => r.test(t);
  const sinDolor = tiene(/\b(no|sin|nada de)\b[a-z ]{0,14}(duele|dolor)/);
  const zona = ZONAS.find(z => z[1].test(t));

  // Primero lo que puede ser serio.
  if (tiene(/desmay|falta (de |el )?aire|no puedo respirar|ahog|vision borrosa|veo borroso|presion en el pecho|opresion|palpitacion/) ||
      (tiene(/pecho/) && tiene(/brazo izquierdo|mandibula|sudor frio|mareo|maread/)))
    return { t: 'Para el entreno ya. Siéntate y avísale a alguien del gym, no te quedes solo. Si hay presión o dolor en el pecho, falta de aire, desmayo, o no se te pasa en unos minutos, llama a emergencias. Hoy no sigas entrenando.', b: [{ t: 'Parar y guardar lo que hice', a: 'terminar' }] };
  if (tiene(/mare(o|ad)|nausea|vomit|ganas de trasbocar|me baje|bajon/))
    return { t: 'Para un momento. Siéntate o acuéstate con las piernas arriba, toma agua a sorbos y respira lento. Si llevas horas sin comer, come algo suave. Si en 10 minutos no estás bien, termina por hoy. Si te desmayas o te duele el pecho, llama a emergencias.', b: [{ t: 'Ya estoy bien, seguir más suave', a: 'ligera' }, { t: 'Parar y guardar lo que hice', a: 'terminar' }] };

  if (tiene(/suena|truena|crack|crac\b|traquea|chasquid/) && !tiene(/maquina|polea|cable/) && (sinDolor || !tiene(/duel|dolor/)))
    return { t: 'Que una articulación suene sin dolor es muy común y casi siempre no es nada. Calienta con una serie liviana y sigue normal. Si empieza a doler, se hincha o sientes que se traba, para ese ejercicio y consulta a un profesional.', b: [] };

  if (!sinDolor && tiene(/duel|dolor|lastim|lesion|pinchaz|punzad|molest|tiron|desgarr|calambre|hinchad|adormec|hormigue/)) {
    if (tiene(/calambre/)) return { t: 'Suelta el peso, estira suave ese músculo unos 30 segundos y toma agua. Cuando se pase, vuelve con menos peso.', b: [{ t: 'Bajar el peso de este ejercicio', a: 'bajar' }, { t: 'Dejarlo para el final', a: 'despues:' + (it ? it.u : '') }] };
    if (tiene(/agujeta|de ayer|del otro dia|muscular/)) return { t: 'Si es el músculo adolorido de un entreno anterior, puedes entrenar: calienta más y baja un poco los pesos. Si es un dolor de punzada o está en una articulación, mejor salta ese ejercicio.', b: [{ t: 'Hacer el día más suave', a: 'ligera' }] };
    if (!zona) return { t: 'Para ese ejercicio, no lo hagas con dolor. ¿Dónde te duele?', b: ['hombro', 'codo', 'muneca', 'espalda', 'rodilla', 'tobillo'].map(z => ({ t: ZONAS.find(x => x[0] === z)[2].replace(/^\w/, c => c.toUpperCase()), a: 'decir:Me duele ' + ZONAS.find(x => x[0] === z)[2] })) };
    const toca = ctx.items.filter(x => x.pend && ctx.info(x.id).z.includes(zona[0]));
    const extra = zona[0] === 'pecho' ? ' Si no es el músculo sino una presión, o te falta el aire, para todo y llama a emergencias.' : '';
    return {
      t: `No entrenes con dolor en ${zona[2]}. ` + (toca.length ? `Hoy te quedan ${toca.length} que trabajan esa zona: ${toca.map(x => ctx.info(x.id).n).join(', ')}. Te recomiendo saltarlos hoy.` : 'De lo que te queda hoy, nada lo carga directamente, así que puedes seguir con cuidado.') + extra + ' Si hay hinchazón, adormecimiento, o sigue doliendo en unos días, que te lo revise un profesional.',
      b: [...(toca.length ? [{ t: 'Saltar esos ejercicios hoy', a: 'zona:' + zona[0] }] : []), { t: 'Parar y guardar lo que hice', a: 'terminar' }]
    };
  }

  const min = minutosDe(t);
  if (tiene(/poco tiempo|afan|apurad|rapido|corto de tiempo|me tengo que ir|sin tiempo|cierran/) || (min && tiene(/tengo|queda|solo|en \d|media hora/)))
    return min ? { t: `Listo, puedo acomodar lo que falta a ${min} minutos: dejo primero lo más importante y quito lo que menos pesa en tu progreso.`, b: [{ t: `Ajustar a ${min} minutos`, a: 'tiempo:' + min }] }
      : { t: `Con tus descansos, lo que falta son unos ${ctx.falta} minutos. ¿Cuánto tiempo tienes?`, b: [20, 30, 45, 60].map(m => ({ t: m + ' minutos', a: 'tiempo:' + m })) };

  if (tiene(/no (hay|esta|tienen|encuentro|tengo)[a-z ]{0,14}(disco|mancuerna|peso)/))
    return { t: 'Usa el peso más cercano hacia abajo y haz 1 o 2 repeticiones más. Cambia el número en la serie para que quede guardado lo que hiciste de verdad.', b: [] };

  if (tiene(/ocupad|llen[ao]|\bfila\b|\bcola\b|esperando|dañad|danad|mala la maquina|no sirve|fuera de servicio|reservad/)) {
    if (!it) return { t: 'Cuéntame cuál máquina.', b: [] };
    const o = opcionesCambio(it, ctx);
    return { t: `${n}: ` + (o.length ? 'puedes cambiarlo solo por hoy por algo que trabaja lo mismo, o dejarlo para más tarde y seguir con el siguiente.' : 'para este no tienes un reemplazo bueno que no esté ya en el día. Déjalo para más tarde y sigue con el siguiente.'),
      b: [...o.map(id => ({ t: 'Cambiar por ' + ctx.info(id).n, a: `cambiar:${it.u}>${id}` })), { t: 'Dejarlo para el final', a: 'despues:' + it.u }] };
  }

  if (tiene(/cansad|agotad|sin energia|sin fuerza|sin ganas|no dormi|dormi (mal|poco)|flojera|pereza|desmotivad|no quiero|mamad[oa]|reventad/))
    return { t: 'Ya llegaste, eso es lo más difícil. Empieza el primer ejercicio y decide después. Si de verdad no hay gasolina, hoy hacemos el día suave: un poco menos de peso y una serie menos por ejercicio. Un día suave suma más que un día perdido.', b: [{ t: 'Hacer el día más suave', a: 'ligera' }, { t: 'Que dure 45 minutos', a: 'tiempo:45' }, { t: 'Le doy completo', a: 'motivar' }] };

  if (tiene(/(hoy|manana|dia de|quiero|voy a|toca) descans|no voy (a ir )?hoy|hoy no (voy|puedo ir)|dia libre/))
    return { t: 'Descansas después de 6 días seguidos, o cuando tú quieras. Si marcas hoy, el ciclo sigue mañana en el Día ' + ctx.toca + '. Para otra fecha, tócala en el calendario de Avances.', b: [{ t: 'Hoy descanso', a: 'libre-hoy' }, { t: 'Ver el calendario', a: 'ver:avances' }] };
  if (tiene(/falte|no fui|perdi (un|el) dia|me salte (un|el) dia|no pude ir/))
    return { t: 'No pasa nada, no dobles el entreno. Sigue con el día que tocaba y corre la semana. Lo que cuenta es volver.', b: [{ t: 'Hacer el Día ' + ctx.toca, a: 'dia:' + ctx.toca }] };
  if (tiene(/progres|avanz|actualiz|cuando subo|como subo|llegue a (las )?(10|diez)/))
    return { t: 'Marca lo que hiciste de verdad. Si en la serie más pesada llegas a la meta, casi siempre 10, al terminar el entreno la app corre los pesos: 40, 42,5 y 45 pasan a 42,5, 45 y 47. Ahí mismo puedes cambiar el peso nuevo o tocar No subir.', b: [] };
  if (tiene(/muy pesad|no pude|no puedo con|no llegue|no me dio|falle|pesa mucho|bajar (el )?peso/))
    return { t: `Es normal que un día no salga. Descansa 30 segundos más y baja un paso en lo que falta de ${n || 'este ejercicio'}. Si pasa dos entrenos seguidos, quédate en ese peso hasta completar las repeticiones.`, b: [{ t: 'Bajar un paso', a: 'bajar' }, { t: 'Dame 30 segundos más', a: 'mas:30' }] };
  if (tiene(/muy (facil|suave|livian)|facilisim|subir (el )?peso|puedo mas|muy poquito/))
    return { t: `¡Eso! Si te sobran 3 repeticiones o más con buena técnica, sube un paso en lo que falta de ${n || 'este ejercicio'}. Al terminar, si llegas a la meta con el peso más alto, la app te lo sube para la próxima.`, b: [{ t: 'Subir un paso', a: 'subir' }] };
  if (tiene(/descans/) && it)
    return { t: `En ${n} descansas ${ctx.descanso(it.id)} segundos. En los pesados, si aún respiras rápido, toma 30 segundos más: rinde más la serie que el afán.`, b: [{ t: '30 segundos más', a: 'mas:30' }] };
  if (tiene(/que sigue|que hago ahora|que falta|cual sigue/)) {
    const p = ctx.items.filter(x => x.pend);
    return { t: p.length ? `Vas en ${ctx.info((ctx.item && ctx.item.pend ? ctx.item : p[0]).id).n}. Te quedan ${p.length} ejercicios, unos ${ctx.falta} minutos.` : 'Ya hiciste todo lo de hoy. Termina el entreno para guardarlo.', b: p.length ? [] : [{ t: 'Terminar y guardar', a: 'terminar' }] };
  }
  if (tiene(/cambi|reemplaz|otro ejercicio|aburri|no me gusta|en vez de/) && it) {
    const o = opcionesCambio(it, ctx);
    return { t: o.length ? `${n} lo puedes cambiar hoy por:` : `Para ${n} no tienes un reemplazo que no esté ya en el día. Puedes saltarlo o dejarlo para el final.`, b: [...o.map(id => ({ t: ctx.info(id).n, a: `cambiar:${it.u}>${id}` })), { t: 'Dejarlo para el final', a: 'despues:' + it.u }] };
  }
  if (tiene(/rutina (original|vieja|anterior|mia)|mi rutina|la original/)) return { t: 'Tu rutina original está guardada en cada día. En Entreno, arriba, toca Mi original para hacerla y Ajustada para volver.', b: [{ t: 'Ir a Entreno', a: 'ver:entreno' }] };
  if (tiene(/saltar|no lo voy a hacer|omitir/) && it) return { t: `¿Saltamos ${n} por hoy?`, b: [{ t: 'Sí, saltarlo', a: 'saltar:' + it.u }, { t: 'Mejor para el final', a: 'despues:' + it.u }] };
  if (tiene(/como (se hace|hago|lo hago|es)|tecnica|postura|forma correcta/) && it) return { t: `${n}: ${ctx.info(it.id).tip}`, b: [CLAUDE] };
  if (tiene(/motiva|animo|\banima/)) return { t: ctx.frase(), b: [] };
  return { t: 'Esa no la sé resolver yo solo. Claude sí puede: te armo la pregunta con tu rutina de hoy y tus pesos para que te responda con todo el contexto.', b: [CLAUDE] };
}
if (typeof module !== 'undefined') module.exports = { responder, llano, minutosDe };
