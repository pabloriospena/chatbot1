// Búsqueda del chatbot. Sin dependencias y sin acceso a la red.
// Divide los textos en trozos y ordena los trozos por parecido con la pregunta (BM25).

const STOP = new Set(
  "para como pero esto esta este esos esas unos unas una uno los las del con por que cual cuales sus mis tus nos les mas muy hay son ser fue era han sin sobre entre desde hasta donde cuando quien quiero puedo puede tengo tiene hacer hago algo todo toda todos todas ese eso aqui alli ahi tambien solo ya si no lo la el en de al y o a se me te su un".split(
    " "
  )
);

export function normalizar(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ñ\s]/g, " ");
}

// Tokens con una raíz corta (primeras 6 letras) para que "presentaciones" y "presentación" coincidan.
export function tokens(texto) {
  return normalizar(texto)
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOP.has(t))
    .map((t) => t.slice(0, 6));
}

// Parte un texto largo en trozos de unos max caracteres, cortando por párrafos.
export function trocear(texto, max = 900) {
  const partes = String(texto || "").split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const trozos = [];
  let actual = "";
  for (const p of partes) {
    if ((actual + " " + p).length > max && actual) {
      trozos.push(actual);
      actual = p;
    } else {
      actual = actual ? actual + " " + p : p;
    }
  }
  if (actual) trozos.push(actual);
  return trozos.flatMap((t) => (t.length > max * 1.6 ? t.match(new RegExp(`.{1,${max}}`, "gs")) : [t]));
}

// Índice BM25. trozos: [{ id, titulo, url, texto, tipo }]
export function crearIndice(trozos) {
  const docs = trozos.map((t) => {
    const toks = tokens(`${t.titulo} ${t.titulo} ${t.texto}`);
    const tf = new Map();
    for (const k of toks) tf.set(k, (tf.get(k) || 0) + 1);
    return { t, tf, largo: toks.length };
  });
  const N = docs.length || 1;
  const df = new Map();
  for (const d of docs) for (const k of d.tf.keys()) df.set(k, (df.get(k) || 0) + 1);
  const promedio = docs.reduce((a, d) => a + d.largo, 0) / N || 1;
  return { docs, df, N, promedio };
}

export function buscar(indice, pregunta, n = 5) {
  const qs = [...new Set(tokens(pregunta))];
  if (!qs.length) return [];
  const k1 = 1.4, b = 0.75;
  const puntos = indice.docs.map((d) => {
    let s = 0;
    for (const q of qs) {
      const f = d.tf.get(q);
      if (!f) continue;
      const idf = Math.log(1 + (indice.N - (indice.df.get(q) || 0) + 0.5) / ((indice.df.get(q) || 0) + 0.5));
      s += (idf * f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.largo) / indice.promedio));
    }
    return { t: d.t, puntos: s };
  });
  return puntos.filter((x) => x.puntos > 0).sort((a, b2) => b2.puntos - a.puntos).slice(0, n);
}
