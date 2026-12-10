// Clasificador TF-IDF + Regresión Logística Multinomial (Softmax) en JavaScript puro.
// Sin dependencias externas y 100% determinista para evaluación reproducible v1-v4.

const PARADA = new Set(
  "el la los las un una unos unas de del al a en por para con sobre entre desde hasta que cual cuales quien quienes como cuando donde y o u e se me te nos les lo le su sus mi mis tu tus es son fue era ser esta este estos estas ese eso esa esos esas hay muy mas ya si".split(" ")
);

export function normalizarTexto(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9ñ\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extraerTokens(texto, ngrams = 1) {
  const palabras = normalizarTexto(texto)
    .split(" ")
    .filter((w) => w.length >= 2 && !PARADA.has(w))
    .map((w) => (w.length > 6 ? w.slice(0, 6) : w));

  if (ngrams < 2 || palabras.length < 2) return palabras;
  const pares = [];
  for (let i = 0; i < palabras.length - 1; i++) {
    pares.push(`${palabras[i]}_${palabras[i + 1]}`);
  }
  return [...palabras, ...pares];
}

function vectorizarMuestra(tokens, vocabIndex, idf) {
  const conteos = new Map();
  for (const tok of tokens) {
    const idx = vocabIndex.get(tok);
    if (idx === undefined) continue;
    conteos.set(idx, (conteos.get(idx) || 0) + 1);
  }
  const indices = [];
  const valores = [];
  let normSq = 0;
  for (const [idx, c] of conteos.entries()) {
    const v = (1 + Math.log(c)) * idf[idx];
    indices.push(idx);
    valores.push(v);
    normSq += v * v;
  }
  const norm = Math.sqrt(normSq) || 1;
  for (let i = 0; i < valores.length; i++) valores[i] /= norm;
  return { indices, valores };
}

function softmax(logits) {
  let max = -Infinity;
  for (let i = 0; i < logits.length; i++) if (logits[i] > max) max = logits[i];
  const exps = new Float64Array(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) {
    const e = Math.exp(logits[i] - max);
    exps[i] = e;
    sum += e;
  }
  for (let i = 0; i < exps.length; i++) exps[i] /= sum || 1;
  return exps;
}

export function entrenarClasificador(muestras, clasesOrdenadas, opciones = {}) {
  const ngrams = opciones.ngrams ?? 1;
  const C = opciones.C ?? 1;
  const classWeight = opciones.classWeight ?? "none";
  const epocas = opciones.epocas ?? 260;
  const lr = opciones.lr ?? 0.1;

  const K = clasesOrdenadas.length;
  const claseAIdx = new Map(clasesOrdenadas.map((c, i) => [c, i]));

  // 1. Vocabulario construido exclusivamente con muestras de entrenamiento
  // Los pares de palabras (bigramas) requieren al menos 2 apariciones en entrenamiento para evitar ruido.
  const tokenized = muestras.map((m) => extraerTokens(m.texto, ngrams));
  const dfMap = new Map();
  for (const toks of tokenized) {
    for (const tok of new Set(toks)) {
      dfMap.set(tok, (dfMap.get(tok) || 0) + 1);
    }
  }
  const vocab = [...dfMap.keys()]
    .filter((tok) => !tok.includes("_") || (dfMap.get(tok) || 0) >= 2)
    .sort();
  const V = vocab.length;
  const vocabIndex = new Map(vocab.map((t, i) => [t, i]));
  const N = muestras.length || 1;
  const idf = new Float64Array(V);
  for (let j = 0; j < V; j++) {
    const df = dfMap.get(vocab[j]) || 0;
    idf[j] = Math.log((1 + N) / (1 + df)) + 1;
  }

  const X = tokenized.map((toks) => vectorizarMuestra(toks, vocabIndex, idf));
  const y = muestras.map((m) => claseAIdx.get(m.clase));

  // 2. Pesos por clase
  const conteosClase = new Float64Array(K);
  for (const yi of y) conteosClase[yi] += 1;
  const pesosClase = new Float64Array(K);
  for (let k = 0; k < K; k++) {
    pesosClase[k] = classWeight === "balanced" ? N / (K * (conteosClase[k] || 1)) : 1.0;
  }
  let sumaPesos = 0;
  for (const yi of y) sumaPesos += pesosClase[yi];
  sumaPesos ||= 1;

  // 3. Optimización determinista con Adam sobre pérdida logística L2
  const W = Array.from({ length: K }, () => new Float64Array(V));
  const b = new Float64Array(K);
  const mW = Array.from({ length: K }, () => new Float64Array(V));
  const vW = Array.from({ length: K }, () => new Float64Array(V));
  const mb = new Float64Array(K);
  const vb = new Float64Array(K);
  const beta1 = 0.9, beta2 = 0.999, eps = 1e-8;
  const l2Factor = 0.025 / C;

  const gW = Array.from({ length: K }, () => new Float64Array(V));
  const gb = new Float64Array(K);
  const logits = new Float64Array(K);

  for (let ep = 1; ep <= epocas; ep++) {
    for (let k = 0; k < K; k++) {
      gW[k].fill(0);
      gb[k] = 0;
    }

    for (let i = 0; i < N; i++) {
      const xi = X[i];
      const yi = y[i];
      const wi = pesosClase[yi];

      for (let k = 0; k < K; k++) {
        let s = b[k];
        const wk = W[k];
        for (let p = 0; p < xi.indices.length; p++) {
          s += wk[xi.indices[p]] * xi.valores[p];
        }
        logits[k] = s;
      }

      const probs = softmax(logits);
      for (let k = 0; k < K; k++) {
        const diff = ((probs[k] - (k === yi ? 1 : 0)) * wi) / sumaPesos;
        gb[k] += diff;
        const gwk = gW[k];
        for (let p = 0; p < xi.indices.length; p++) {
          gwk[xi.indices[p]] += diff * xi.valores[p];
        }
      }
    }

    const b1Corr = 1 - Math.pow(beta1, ep);
    const b2Corr = 1 - Math.pow(beta2, ep);

    for (let k = 0; k < K; k++) {
      mb[k] = beta1 * mb[k] + (1 - beta1) * gb[k];
      vb[k] = beta2 * vb[k] + (1 - beta2) * gb[k] * gb[k];
      const mHatB = mb[k] / b1Corr;
      const vHatB = vb[k] / b2Corr;
      b[k] -= lr * (mHatB / (Math.sqrt(vHatB) + eps));

      const wk = W[k], gwk = gW[k], mwk = mW[k], vwk = vW[k];
      for (let j = 0; j < V; j++) {
        const grad = gwk[j] + l2Factor * wk[j];
        mwk[j] = beta1 * mwk[j] + (1 - beta1) * grad;
        vwk[j] = beta2 * vwk[j] + (1 - beta2) * grad * grad;
        const mHat = mwk[j] / b1Corr;
        const vHat = vwk[j] / b2Corr;
        wk[j] -= lr * (mHat / (Math.sqrt(vHat) + eps));
      }
    }
  }

  return {
    parametros: { ngrams, C, classWeight, epocas, lr, tamanoVocabulario: V },
    clasesOrdenadas,
    predecir(texto) {
      const toks = extraerTokens(texto, ngrams);
      const vec = vectorizarMuestra(toks, vocabIndex, idf);
      const out = new Float64Array(K);
      for (let k = 0; k < K; k++) {
        let s = b[k];
        const wk = W[k];
        for (let p = 0; p < vec.indices.length; p++) {
          s += wk[vec.indices[p]] * vec.valores[p];
        }
        out[k] = s;
      }
      const probs = softmax(out);
      let bestK = 0;
      for (let k = 1; k < K; k++) if (probs[k] > probs[bestK]) bestK = k;

      const fueraIdx = claseAIdx.get("fuera_de_alcance");
      if (fueraIdx !== undefined && vec.indices.length === 0) {
        bestK = fueraIdx;
      }

      const distribucion = clasesOrdenadas.map((c, k) => ({ clase: c, probabilidad: Number(probs[k].toFixed(4)) }));
      return {
        clase: clasesOrdenadas[bestK],
        confianza: Number(probs[bestK].toFixed(4)),
        probabilidades: distribucion,
        tokensDetectados: toks,
      };
    },
  };
}
