import { clasificarPregunta, obtenerEvaluacionCompleta } from "../lib/evaluador.js";

export function obtenerResumenEvaluacion(_req, res) {
  const ev = obtenerEvaluacionCompleta();
  return res.json({
    generadoEn: ev.generadoEn,
    claseCritica: ev.claseCritica,
    clases: ev.clases,
    trazabilidad: ev.trazabilidad,
    versiones: ev.versiones,
  });
}

export function probarMensajeEnVersiones(req, res) {
  const texto = String(req.body?.texto ?? "").trim().slice(0, 500);
  if (texto.length < 3) {
    return res.status(400).json({ error: "Escribe una consulta de prueba de al menos 3 caracteres." });
  }
  const ev = obtenerEvaluacionCompleta();
  const resultados = ev.versiones.map((v) => {
    const pred = clasificarPregunta(texto, v.id);
    const claseInfo = ev.clases.find((c) => c.id === pred.clase);
    return {
      version: v.id,
      cambio: v.cambio,
      queHace: v.queHace,
      claseId: pred.clase,
      claseNombre: claseInfo?.nombre || pred.clase,
      confianza: pred.confianza,
      tokensDetectados: pred.tokensDetectados.slice(0, 10),
      probabilidades: pred.probabilidades,
    };
  });
  return res.json({ texto, resultados });
}
