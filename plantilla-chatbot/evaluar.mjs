// Evalúa el clasificador y el buscador de Arrendamientos Horizonte. Uso: npm run evaluar
import { obtenerEvaluacionCompleta, CLASE_CRITICA } from "./lib/evaluador.js";

const ev = obtenerEvaluacionCompleta(process.cwd(), true);

console.log("=== COMPARACIÓN DE 4 VERSIONES (UN SOLO CAMBIO ENTRE CADA UNA) ===");
for (const v of ev.versiones) {
  console.log(
    `${v.id} | ${v.cambio.padEnd(46)} | Aciertos: ${v.aciertos}/${v.total} (${(v.exactitud * 100).toFixed(1)}%) | Exhaustividad ${CLASE_CRITICA}: ${v.exhaustividadCritica.toFixed(2)} | F1 macro: ${v.f1Macro.toFixed(2)}`
  );
}

const ultima = ev.versiones[ev.versiones.length - 1];
console.log(`\n=== MÉTRICAS POR CLASE (${ultima.id}) ===`);
for (const c of ultima.porClase) {
  console.log(
    `${c.nombre.padEnd(28)} | Reales: ${String(c.reales).padStart(2)} | Precisión: ${c.precision.toFixed(2)} | Exhaustividad: ${c.exhaustividad.toFixed(2)} | F1: ${c.f1.toFixed(2)}`
  );
}

console.log(`\nHuella SHA-256 dataset: ${ev.trazabilidad.datosHuella.datasetSha256.slice(0, 16)}...`);
console.log(`Semilla: ${ev.trazabilidad.particion.semilla} (${ev.trazabilidad.particion.entrenamiento} train / ${ev.trazabilidad.particion.validacion} val)`);
