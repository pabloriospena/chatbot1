# Mi chatbot con mis datos

Un chatbot que responde solo con los documentos de la carpeta `datos/`. Plantilla de Estud-IA, nivel intermedio.

## Qué hay aquí
- `datos/` tus documentos en archivos `.md` (el primero `# Título`). Aquí cambias lo que sabe el chatbot.
- `lib/buscar.js` y `lib/cargar.js` la búsqueda de los trozos más parecidos a la pregunta.
- `api/chat.js` la función que llama a Groq. Cambia los textos entre corchetes.
- `index.html` la página con el chat.
- `preguntas.json` y `evaluar.mjs` tus preguntas de prueba y su medición.

## Pasos rápidos
1. Reemplaza los archivos de `datos/` por los tuyos (ficticios o con permiso, sin datos personales).
2. Cambia en `api/chat.js` el nombre del proyecto y lo que NO debe salir.
3. `npm run evaluar` y revisa los resultados.
4. Sube el repo a GitHub, impórtalo en Vercel y agrega la variable `GROQ_API_KEY`.

La guía completa está en la clase 7 de Estud-IA intermedio.
