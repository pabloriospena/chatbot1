// Lee todos los archivos .md de la carpeta datos/ y los parte en trozos.
// Cada archivo es un documento. Su título es la primera línea que empieza con "# ".
// Para que el chatbot sepa algo nuevo, agrega o cambia un archivo en datos/ y haz git push.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { trocear, crearIndice } from "./buscar.js";

export function cargarTrozos(carpeta = path.join(process.cwd(), "datos")) {
  const trozos = [];
  for (const archivo of readdirSync(carpeta).filter((f) => f.endsWith(".md")).sort()) {
    const texto = readFileSync(path.join(carpeta, archivo), "utf8");
    const titulo = (texto.match(/^#\s+(.+)$/m) || [, archivo])[1].trim();
    trocear(texto.replace(/^#\s+.+$/m, "").trim()).forEach((t, i) =>
      trozos.push({ id: `${archivo}:${i}`, titulo, url: archivo, tipo: "documento", texto: t })
    );
  }
  return trozos;
}

let cache = null;
export const indice = () => (cache ??= crearIndice(cargarTrozos()));
