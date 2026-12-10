import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { trocear } from "../lib/buscar.js";

export function listarDocumentos(_req, res) {
  const carpeta = path.join(process.cwd(), "datos");
  const archivos = readdirSync(carpeta).filter((f) => f.endsWith(".md")).sort();

  const documentos = archivos.map((archivo) => {
    const contenido = readFileSync(path.join(carpeta, archivo), "utf8");
    const titulo = (contenido.match(/^#\s+(.+)$/m) || [, archivo])[1].trim();
    const cuerpo = contenido.replace(/^#\s+.+$/m, "").trim();
    const trozos = trocear(cuerpo);
    const palabras = contenido.split(/\s+/).filter(Boolean).length;
    return {
      archivo,
      titulo,
      palabras,
      trozos: trozos.length,
      contenido,
    };
  });

  return res.json({ documentos });
}
