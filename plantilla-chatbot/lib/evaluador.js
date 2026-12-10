import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { entrenarClasificador } from "./clasificador.js";

export const SEMILLA_PARTICION = 2026;
export const CLASE_CRITICA = "terminacion";

export const VERSIONES_CONFIG = [
  {
    id: "v1",
    nombre: "v1",
    cambio: "primera versión: palabras sueltas, C = 1",
    queHace:
      "Convierte cada pregunta en un vector TF-IDF de palabras sueltas (unigramas) y entrena una regresión logística multinomial con regularización L2 fuerte (C = 1). Al penalizar pesos grandes, el modelo es conservador y tiende a favorecer las clases con más ejemplos.",
    leccion:
      "Sirve como línea base. Muestra por qué la exactitud global (59,1%) oculta que la clase minoritaria Terminación queda en 0,00 de exhaustividad.",
    parametros: { ngrams: 1, C: 1, classWeight: "none", epocas: 260, lr: 0.12 },
  },
  {
    id: "v2",
    nombre: "v2",
    cambio: "solo C: de 1 a 10",
    queHace:
      "Mantiene exactamente el mismo vocabulario de palabras sueltas, pero reduce 10 veces la penalización L2 (C pasa de 1 a 10). Esto permite que palabras clave muy informativas del dominio adquieran mayor peso en las probabilidades Softmax.",
    leccion:
      "Ajustar la regularización sin tocar los datos mejora la exactitud (+9,1 puntos) y saca a Terminación del 0,00 hasta 0,38 de exhaustividad.",
    parametros: { ngrams: 1, C: 10, classWeight: "none", epocas: 260, lr: 0.12 },
  },
  {
    id: "v3",
    nombre: "v3",
    cambio: "solo el vocabulario: palabras y pares de palabras",
    queHace:
      "Mantiene C = 10 sin balanceo, pero amplía el vocabulario para incluir pares consecutivos de palabras (bigramas con al menos 2 apariciones en entrenamiento, como «cobro_doble» o «estudio_credit»), buscando diferenciar frases compuestas.",
    leccion:
      "Demuestra empíricamente que en un corpus pequeño (132 ejemplos de entrenamiento), agregar más características puede diluir el vector TF-IDF y bajar levemente 1 acierto si no se compensa el desbalance.",
    parametros: { ngrams: 2, C: 10, classWeight: "none", epocas: 260, lr: 0.12 },
  },
  {
    id: "v4",
    nombre: "v4",
    cambio: "solo class_weight: balanced",
    queHace:
      "Conserva los bigramas y C = 10, pero pondera la función de pérdida inversamente al tamaño de cada clase (N / (K · N_c)). Así, equivocarse en Terminación o Pólizas cuesta proporcionalmente más que equivocarse en Pagos.",
    leccion:
      "Logra el mejor equilibrio del experimento: sube la exhaustividad de Terminación de 0,38 a 0,63 y alcanza el F1 macro más alto (0,68).",
    parametros: { ngrams: 2, C: 10, classWeight: "balanced", epocas: 260, lr: 0.12 },
  },
];

// PRNG determinista Mulberry32 para reproducir exactamente la partición con la semilla dada
function crearRng(semilla) {
  let a = semilla >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function barajarDeterminista(lista, rng) {
  const arr = [...lista];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function particionEstratificada(ejemplos, clases, semilla = SEMILLA_PARTICION) {
  const rng = crearRng(semilla);
  const entrenamiento = [];
  const validacion = [];

  for (const c of clases) {
    const grupo = barajarDeterminista(
      ejemplos.filter((e) => e.clase === c.id),
      rng
    );
    const corte = Math.round((grupo.length * 2) / 3);
    entrenamiento.push(...grupo.slice(0, corte));
    validacion.push(...grupo.slice(corte));
  }
  return { entrenamiento, validacion };
}

function calcularHuellas(baseDir) {
  const preguntasPath = path.join(baseDir, "preguntas.json");
  const preguntasRaw = readFileSync(preguntasPath, "utf8");
  const huellaDataset = createHash("sha256").update(preguntasRaw).digest("hex");

  const datosDir = path.join(baseDir, "datos");
  const archivosDatos = readdirSync(datosDir).filter((f) => f.endsWith(".md")).sort();
  const hashDatos = createHash("sha256");
  const detalleArchivos = archivosDatos.map((archivo) => {
    const contenido = readFileSync(path.join(datosDir, archivo), "utf8");
    const sha = createHash("sha256").update(contenido).digest("hex");
    hashDatos.update(archivo + ":" + sha + "\n");
    return { archivo, sha256: sha.slice(0, 12) };
  });

  return {
    datasetArchivo: "preguntas.json",
    datasetSha256: huellaDataset,
    documentosSha256: hashDatos.digest("hex"),
    archivosDocumentos: detalleArchivos,
  };
}

function evaluarModelo(modelo, validacion, clasesInfo) {
  const clasesIds = clasesInfo.map((c) => c.id);
  const K = clasesIds.length;
  const idxMap = new Map(clasesIds.map((id, i) => [id, i]));

  const celdas = Array.from({ length: K }, () =>
    Array.from({ length: K }, () => ({ count: 0, ejemplos: [] }))
  );

  let aciertos = 0;
  const predicciones = [];

  for (const muestra of validacion) {
    const res = modelo.predecir(muestra.texto);
    const rIdx = idxMap.get(muestra.clase);
    const pIdx = idxMap.get(res.clase);
    const acierto = muestra.clase === res.clase;
    if (acierto) aciertos++;

    celdas[rIdx][pIdx].count += 1;
    celdas[rIdx][pIdx].ejemplos.push({
      texto: muestra.texto,
      real: muestra.clase,
      predicho: res.clase,
      confianza: res.confianza,
      acierto,
    });

    predicciones.push({
      texto: muestra.texto,
      real: muestra.clase,
      predicho: res.clase,
      confianza: res.confianza,
      acierto,
    });
  }

  const porClase = clasesInfo.map((c, i) => {
    const tp = celdas[i][i].count;
    let reales = 0;
    let predichos = 0;
    for (let j = 0; j < K; j++) {
      reales += celdas[i][j].count;
      predichos += celdas[j][i].count;
    }
    const precision = predichos > 0 ? tp / predichos : 0;
    const exhaustividad = reales > 0 ? tp / reales : 0;
    const f1 = precision + exhaustividad > 0 ? (2 * precision * exhaustividad) / (precision + exhaustividad) : 0;
    return {
      id: c.id,
      nombre: c.nombre,
      archivo: c.archivo,
      reales,
      predichos,
      aciertos: tp,
      precision: Number(precision.toFixed(4)),
      exhaustividad: Number(exhaustividad.toFixed(4)),
      f1: Number(f1.toFixed(4)),
    };
  });

  const total = validacion.length || 1;
  const exactitud = Number((aciertos / total).toFixed(4));
  const f1Macro = Number((porClase.reduce((s, c) => s + c.f1, 0) / K).toFixed(4));
  const claseCritica = porClase.find((c) => c.id === CLASE_CRITICA);

  return {
    aciertos,
    total: validacion.length,
    exactitud,
    f1Macro,
    exhaustividadCritica: claseCritica ? claseCritica.exhaustividad : 0,
    porClase,
    matrizConfusion: {
      clases: clasesInfo.map((c) => ({ id: c.id, nombre: c.nombre })),
      celdas,
    },
    predicciones,
    errores: predicciones.filter((p) => !p.acierto),
  };
}

let cacheEvaluacion = null;

export function obtenerEvaluacionCompleta(baseDir = process.cwd(), forzar = false) {
  if (cacheEvaluacion && !forzar) return cacheEvaluacion;

  const { clases, ejemplos } = JSON.parse(readFileSync(path.join(baseDir, "preguntas.json"), "utf8"));
  const clasesIds = clases.map((c) => c.id);
  const { entrenamiento, validacion } = particionEstratificada(ejemplos, clases, SEMILLA_PARTICION);
  const huellas = calcularHuellas(baseDir);

  const NTrain = entrenamiento.length || 1;
  const KClases = clases.length || 1;
  const pesosClasesDetalle = clases.map((c) => {
    const nc = entrenamiento.filter((e) => e.clase === c.id).length;
    const pesoBalanced = Number((NTrain / (KClases * (nc || 1))).toFixed(4));
    return {
      id: c.id,
      nombre: c.nombre,
      nc,
      pesoNone: 1,
      pesoBalanced,
    };
  });

  let pkgVersiones = {};
  try {
    const rootPkg = JSON.parse(readFileSync(path.resolve(baseDir, "..", "package.json"), "utf8"));
    pkgVersiones = rootPkg.dependencies || {};
  } catch {
    pkgVersiones = {};
  }

  const versiones = [];
  const modelos = {};

  for (const cfg of VERSIONES_CONFIG) {
    const modelo = entrenarClasificador(entrenamiento, clasesIds, cfg.parametros);
    const metricas = evaluarModelo(modelo, validacion, clases);
    modelos[cfg.id] = modelo;
    versiones.push({
      id: cfg.id,
      nombre: cfg.nombre,
      cambio: cfg.cambio,
      queHace: cfg.queHace,
      leccion: cfg.leccion,
      parametros: modelo.parametros,
      ...metricas,
    });
  }

  cacheEvaluacion = {
    generadoEn: new Date().toISOString(),
    claseCritica: {
      id: CLASE_CRITICA,
      nombre: clases.find((c) => c.id === CLASE_CRITICA)?.nombre || CLASE_CRITICA,
    },
    clases,
    trazabilidad: {
      datosHuella: huellas,
      particion: {
        semilla: SEMILLA_PARTICION,
        totalEjemplos: ejemplos.length,
        entrenamiento: entrenamiento.length,
        validacion: validacion.length,
        numClases: KClases,
        estrategia: "Estratificada 67% entrenamiento / 33% validación",
        pesosClasesDetalle,
      },
      versionesEntorno: {
        node: process.version,
        plataforma: `${process.platform} (${process.arch})`,
        dependencias: pkgVersiones,
      },
    },
    versiones,
    modelos,
  };

  return cacheEvaluacion;
}

export function clasificarPregunta(texto, versionId = "v4", baseDir = process.cwd()) {
  const ev = obtenerEvaluacionCompleta(baseDir);
  const modelo = ev.modelos[versionId] || ev.modelos.v4;
  return modelo.predecir(texto);
}
