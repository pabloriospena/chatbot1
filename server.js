import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import chatHandler from "./plantilla-chatbot/api/chat.js";
import { obtenerResumenEvaluacion, probarMensajeEnVersiones } from "./plantilla-chatbot/api/evaluacion.js";
import { listarDocumentos } from "./plantilla-chatbot/api/documentos.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.join(__dirname, "plantilla-chatbot");

process.chdir(appDir);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

app.use(express.json({ limit: "1mb" }));

app.all("/api/chat", (req, res, next) => {
  Promise.resolve(chatHandler(req, res)).catch(next);
});

app.get("/api/evaluacion", (req, res, next) => {
  try {
    obtenerResumenEvaluacion(req, res);
  } catch (err) {
    next(err);
  }
});

app.post("/api/evaluacion/probar", (req, res, next) => {
  try {
    probarMensajeEnVersiones(req, res);
  } catch (err) {
    next(err);
  }
});

app.get("/api/documentos", (req, res, next) => {
  try {
    listarDocumentos(req, res);
  } catch (err) {
    next(err);
  }
});

app.get("/styles.css", (_req, res) => {
  res.sendFile(path.join(appDir, "styles.css"));
});

app.get("/app.js", (_req, res) => {
  res.sendFile(path.join(appDir, "app.js"));
});

app.get(["/", "/index.html"], (_req, res) => {
  res.sendFile(path.join(appDir, "index.html"));
});

app.use((err, _req, res, _next) => {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Solicitud JSON inválida." });
  }
  console.error(err);
  return res.status(500).json({ error: "Error interno del servidor." });
});

app.listen(PORT, HOST, () => {
  console.log(`Servidor iniciado en http://${HOST}:${PORT}`);
});
