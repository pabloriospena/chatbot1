const fmt2 = new Intl.NumberFormat("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtPct = new Intl.NumberFormat("es-CO", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });

const PREGUNTAS_EJEMPLO = [
  {
    categoria: "Requisitos y estudio",
    texto: "¿Qué documentos piden para arrendar si soy trabajador independiente?",
  },
  {
    categoria: "Contratos y alzas",
    texto: "¿Cómo funciona el incremento anual del canon en vivienda y locales?",
  },
  {
    categoria: "Cánones y pagos",
    texto: "¿Desde qué día cobran intereses de mora y qué medios de pago aceptan?",
  },
  {
    categoria: "Mantenimiento",
    texto: "Hay una fuga de agua en el baño, ¿la paga el propietario o el inquilino?",
  },
  {
    categoria: "Pólizas y mascotas",
    texto: "¿Qué diferencia hay entre contratar póliza de arrendamiento o presentar codeudor?",
  },
  {
    categoria: "Terminación y entrega",
    texto: "¿Con cuántos meses de anticipación debo avisar para entregar el apartamento?",
  },
  {
    categoria: "Fuera de alcance",
    texto: "¿Venden apartamentos usados o tramitan créditos hipotecarios?",
  },
];

const estado = {
  vista: "chat",
  evaluacion: null,
  versionActiva: "v4",
  temaConcepto: "todos",
  celdaSeleccionada: null,
  documentos: null,
  mensajes: [],
  enviando: false,
};

// Elementos del DOM
const sidebar = document.getElementById("sidebar");
const backdrop = document.getElementById("sidebar-backdrop");
const btnOpenSidebar = document.getElementById("btn-open-sidebar");
const btnCloseSidebar = document.getElementById("btn-close-sidebar");
const navBtns = document.querySelectorAll(".nav-btn");
const headerTitle = document.getElementById("header-title");
const btnHeaderAction = document.getElementById("btn-header-action");
const chatVersionSelect = document.getElementById("chat-version-select");
const sidebarAccuracySummary = document.getElementById("sidebar-accuracy-summary");
const sidebarVersionExplain = document.getElementById("sidebar-version-explain");
const sidebarPrompts = document.getElementById("sidebar-prompts");

const viewChat = document.getElementById("view-chat");
const viewEvaluacion = document.getElementById("view-evaluacion");
const viewDocumentos = document.getElementById("view-documentos");

const chatEmptyState = document.getElementById("chat-empty-state");
const starterGrid = document.getElementById("starter-grid");
const chatLog = document.getElementById("chat-log");
const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");
const chatSubmit = document.getElementById("chat-submit");
const charCounter = document.getElementById("char-counter");

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function toggleSidebar(abrir) {
  if (abrir) {
    sidebar.classList.remove("-translate-x-full");
    backdrop.classList.remove("hidden");
  } else {
    sidebar.classList.add("-translate-x-full");
    backdrop.classList.add("hidden");
  }
}

btnOpenSidebar.addEventListener("click", () => toggleSidebar(true));
btnCloseSidebar.addEventListener("click", () => toggleSidebar(false));
backdrop.addEventListener("click", () => toggleSidebar(false));

function cambiarVista(vista) {
  estado.vista = vista;
  toggleSidebar(false);

  viewChat.classList.toggle("hidden", vista !== "chat");
  viewEvaluacion.classList.toggle("hidden", vista !== "evaluacion");
  viewDocumentos.classList.toggle("hidden", vista !== "documentos");

  navBtns.forEach((btn) => {
    const activa = btn.dataset.view === vista;
    btn.className = activa
      ? "nav-btn w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 bg-teal-50 text-teal-900"
      : "nav-btn w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 text-slate-600 hover:bg-slate-100 hover:text-slate-900";
  });

  if (vista === "chat") {
    headerTitle.textContent = "Asistente de Arrendamientos";
    btnHeaderAction.textContent = "Nueva conversación";
  } else if (vista === "evaluacion") {
    headerTitle.textContent = "Evaluación Técnica del Modelo";
    btnHeaderAction.textContent = "Exportar artefacto JSON";
    if (!estado.evaluacion) cargarEvaluacion();
  } else {
    headerTitle.textContent = "Base Documental (datos/)";
    btnHeaderAction.textContent = "Ir al chat";
    if (!estado.documentos) cargarDocumentos();
  }
}

navBtns.forEach((btn) => {
  btn.addEventListener("click", () => cambiarVista(btn.dataset.view));
});

document.getElementById("btn-go-eval-from-chat").addEventListener("click", () => {
  estado.versionActiva = chatVersionSelect.value;
  cambiarVista("evaluacion");
  if (estado.evaluacion) renderEvaluacion();
});

btnHeaderAction.addEventListener("click", () => {
  if (estado.vista === "chat") {
    estado.mensajes = [];
    renderMensajes();
    chatInput.focus();
  } else if (estado.vista === "evaluacion") {
    descargarArtefacto();
  } else {
    cambiarVista("chat");
  }
});

// Prompts rápidos en barra lateral y pantalla inicial
function renderPromptsIniciales() {
  sidebarPrompts.replaceChildren();
  starterGrid.replaceChildren();

  PREGUNTAS_EJEMPLO.forEach((item, idx) => {
    const sbBtn = el(
      "button",
      "w-full text-left px-3 py-2 rounded-lg text-xs text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors leading-snug"
    );
    sbBtn.type = "button";
    sbBtn.textContent = item.texto;
    sbBtn.addEventListener("click", () => {
      if (estado.vista !== "chat") cambiarVista("chat");
      enviarPregunta(item.texto);
    });
    sidebarPrompts.appendChild(sbBtn);

    if (idx < 6) {
      const cardBtn = el(
        "button",
        "text-left p-4 rounded-xl bg-white border border-slate-200 hover:border-teal-600 hover:bg-teal-50/30 transition-colors space-y-1.5"
      );
      cardBtn.type = "button";
      cardBtn.appendChild(el("p", "text-xs font-medium text-teal-800", item.categoria));
      cardBtn.appendChild(el("p", "text-sm text-slate-800 leading-snug", item.texto));
      cardBtn.addEventListener("click", () => enviarPregunta(item.texto));
      starterGrid.appendChild(cardBtn);
    }
  });
}

function construirPanelExplicacionMensaje(c, modo) {
  const panel = el("div", "mt-2 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs");

  const topInfo = el("div", "space-y-1");
  topInfo.appendChild(
    el("p", "font-medium text-slate-900", `Qué hizo el clasificador ${c.version} (${c.cambio})`)
  );
  topInfo.appendChild(el("p", "text-slate-600 leading-relaxed", c.queHace));
  panel.appendChild(topInfo);

  if (c.topProbabilidades?.length) {
    const probBox = el("div", "space-y-1.5 pt-2 border-t border-slate-200/80");
    probBox.appendChild(el("p", "font-medium text-slate-700", "Probabilidades Softmax asignadas (Top 3)"));
    for (const p of c.topProbabilidades) {
      const fila = el("div", "space-y-1");
      const labelRow = el("div", "flex items-center justify-between text-slate-700");
      labelRow.appendChild(el("span", p.claseId === c.claseId ? "font-semibold text-teal-900" : "", p.claseNombre));
      labelRow.appendChild(el("span", "font-mono tabular-nums", fmtPct.format(p.probabilidad)));
      fila.appendChild(labelRow);

      const track = el("div", "h-1.5 w-full bg-slate-200 rounded-full overflow-hidden");
      const bar = el(
        "div",
        p.claseId === c.claseId ? "h-full bg-teal-700 rounded-full" : "h-full bg-slate-400 rounded-full"
      );
      bar.style.width = `${Math.max(2, Math.round(p.probabilidad * 100))}%`;
      track.appendChild(bar);
      fila.appendChild(track);
      probBox.appendChild(fila);
    }
    panel.appendChild(probBox);
  }

  const foot = el("div", "pt-2 border-t border-slate-200/80 space-y-1 text-slate-600");
  const tokensText = c.tokensDetectados?.length ? c.tokensDetectados.join(", ") : "ninguno en el vocabulario de entrenamiento";
  foot.appendChild(el("p", "font-mono text-[11px] text-slate-700", `Tokens/raíces evaluados: ${tokensText}`));
  const modoLabel =
    modo === "filtro_alcance"
      ? "Filtro fuera de alcance activado (sin evidencia suficiente en datos/)"
      : modo === "groq"
      ? "Respuesta redactada con LLM sobre los fragmentos recuperados"
      : "Respuesta directa desde los fragmentos recuperados por BM25";
  foot.appendChild(
    el(
      "p",
      "font-mono text-[11px] text-slate-500 tabular-nums",
      `Puntaje BM25 máx: ${fmt2.format(c.puntajeBM25 || 0)} · Documento priorizado: ${c.documentoPriorizado || "ninguno"} · ${modoLabel}`
    )
  );
  panel.appendChild(foot);

  return panel;
}

function renderMensajes() {
  const hayMensajes = estado.mensajes.length > 0;
  chatEmptyState.classList.toggle("hidden", hayMensajes);
  chatLog.classList.toggle("hidden", !hayMensajes);

  chatLog.replaceChildren();
  estado.mensajes.forEach((m, index) => {
    const wrapper = el("div", m.rol === "yo" ? "flex justify-end" : "flex justify-start");

    if (m.rol === "yo") {
      const bubble = el(
        "div",
        "max-w-[85%] sm:max-w-[75%] bg-teal-700 text-white rounded-2xl rounded-br-sm px-4 py-3 text-sm sm:text-base leading-relaxed whitespace-pre-wrap",
        m.texto
      );
      wrapper.appendChild(bubble);
    } else if (m.cargando) {
      const bubble = el("div", "max-w-[85%] sm:max-w-[75%] bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-5 py-4 space-y-2 w-72");
      bubble.appendChild(el("div", "h-3 bg-slate-200 rounded w-3/4"));
      bubble.appendChild(el("div", "h-3 bg-slate-100 rounded w-1/2"));
      wrapper.appendChild(bubble);
    } else if (m.error) {
      const bubble = el("div", "max-w-[85%] sm:max-w-[75%] bg-rose-50 border border-rose-200 text-rose-900 rounded-2xl rounded-bl-sm px-5 py-3.5 text-sm", m.texto);
      wrapper.appendChild(bubble);
    } else {
      const col = el("div", "max-w-[92%] sm:max-w-[82%] space-y-1.5");
      const bubble = el(
        "div",
        "bg-white border border-slate-200 text-slate-900 rounded-2xl rounded-bl-sm px-5 py-4 text-sm sm:text-base leading-relaxed whitespace-pre-wrap",
        m.texto
      );
      col.appendChild(bubble);

      const metaParts = [];
      if (m.clasificacion) {
        metaParts.push(`Clase: ${m.clasificacion.claseNombre}`);
        metaParts.push(`Confianza: ${fmt2.format(m.clasificacion.confianza)}`);
        metaParts.push(`Modelo: ${m.clasificacion.version}`);
      }
      if (m.fuentes?.length) {
        metaParts.push(`Fuente: ${m.fuentes.join(", ")}`);
      }
      if (metaParts.length) {
        const metaRow = el("div", "px-1 flex flex-wrap items-center justify-between gap-2");
        const metaLine = el("div", "flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 font-mono tabular-nums");
        metaParts.forEach((part, idx) => {
          if (idx > 0) metaLine.appendChild(el("span", "text-slate-300", "·"));
          metaLine.appendChild(el("span", "", part));
        });
        metaRow.appendChild(metaLine);

        if (m.clasificacion) {
          const toggleBtn = el(
            "button",
            "text-xs font-medium text-teal-800 hover:text-teal-950 underline underline-offset-2 whitespace-nowrap shrink-0",
            m.mostrarExplicacion ? "Ocultar explicación" : `Cómo lo clasificó ${m.clasificacion.version}`
          );
          toggleBtn.type = "button";
          toggleBtn.setAttribute("aria-expanded", String(Boolean(m.mostrarExplicacion)));
          toggleBtn.addEventListener("click", () => {
            estado.mensajes[index].mostrarExplicacion = !estado.mensajes[index].mostrarExplicacion;
            renderMensajes();
          });
          metaRow.appendChild(toggleBtn);
        }
        col.appendChild(metaRow);
      }

      if (m.clasificacion && m.mostrarExplicacion) {
        col.appendChild(construirPanelExplicacionMensaje(m.clasificacion, m.modo));
      }

      wrapper.appendChild(col);
    }

    chatLog.appendChild(wrapper);
  });
  chatLog.scrollTop = chatLog.scrollHeight;
}

async function enviarPregunta(texto) {
  const mensaje = String(texto || "").trim();
  if (!mensaje || estado.enviando) return;

  estado.enviando = true;
  chatSubmit.disabled = true;
  chatInput.value = "";
  chatInput.style.height = "auto";
  charCounter.textContent = "0 / 500";

  estado.mensajes.push({ rol: "yo", texto: mensaje });
  estado.mensajes.push({ rol: "bot", cargando: true });
  renderMensajes();

  try {
    const r = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mensaje, version: chatVersionSelect.value }),
    });
    const d = await r.json();
    estado.mensajes.pop();
    if (!r.ok) {
      estado.mensajes.push({ rol: "bot", error: true, texto: d.error || "No se pudo procesar la solicitud." });
    } else {
      estado.mensajes.push({
        rol: "bot",
        texto: d.respuesta,
        fuentes: d.fuentes || [],
        clasificacion: d.clasificacion || null,
        modo: d.modo || "base_documental",
        mostrarExplicacion: false,
      });
    }
  } catch {
    estado.mensajes.pop();
    estado.mensajes.push({ rol: "bot", error: true, texto: "No pude conectarme con el servidor." });
  } finally {
    estado.enviando = false;
    chatSubmit.disabled = false;
    renderMensajes();
  }
}

chatInput.addEventListener("input", () => {
  charCounter.textContent = `${chatInput.value.length} / 500`;
  chatInput.style.height = "auto";
  chatInput.style.height = `${Math.min(chatInput.scrollHeight, 144)}px`;
});

chatInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    chatForm.requestSubmit();
  }
});

chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  enviarPregunta(chatInput.value);
});

// Evaluación técnica
async function cargarEvaluacion() {
  try {
    const r = await fetch("/api/evaluacion");
    if (!r.ok) throw new Error("Error cargando evaluación");
    estado.evaluacion = await r.json();
    actualizarResumenLateral();
    renderEvaluacion();
  } catch (err) {
    console.error(err);
  }
}

function actualizarResumenLateral() {
  if (!estado.evaluacion) return;
  const v = estado.evaluacion.versiones.find((x) => x.id === chatVersionSelect.value) || estado.evaluacion.versiones[3];
  if (v) {
    sidebarAccuracySummary.textContent = `${v.aciertos}/${v.total} (${fmtPct.format(v.exactitud)})`;
    sidebarVersionExplain.textContent = `${v.cambio}. ${v.leccion}`;
    document.getElementById("chat-banner-version").textContent = v.nombre;
    document.getElementById("chat-banner-cambio").textContent = `${v.cambio} · Exactitud ${v.aciertos}/${v.total} · F1 ${fmt2.format(v.f1Macro)}`;
    document.getElementById("chat-banner-desc").textContent = v.queHace;
  }
}

chatVersionSelect.addEventListener("change", actualizarResumenLateral);

function obtenerVersionActiva() {
  return estado.evaluacion.versiones.find((v) => v.id === estado.versionActiva) || estado.evaluacion.versiones[0];
}

function seleccionarVersion(id) {
  estado.versionActiva = id;
  estado.celdaSeleccionada = null;
  renderEvaluacion();
}

function describirMayorConfusion(v) {
  const clases = v.matrizConfusion.clases;
  const celdas = v.matrizConfusion.celdas;
  let maxCount = 0;
  let mejorPar = null;

  for (let r = 0; r < clases.length; r++) {
    for (let p = 0; p < clases.length; p++) {
      if (r === p) continue;
      const c = celdas[r][p].count;
      if (c > maxCount) {
        maxCount = c;
        mejorPar = { real: clases[r].nombre, pred: clases[p].nombre, count: c };
      }
    }
  }

  if (!mejorPar) return "Sin confusiones registradas en validación.";
  return `Principal foco de confusión en ${v.nombre}: ${mejorPar.count} mensajes reales de «${mejorPar.real}» se predijeron como «${mejorPar.pred}» (por vocabulario compartido).`;
}

function renderEvaluacion() {
  const ev = estado.evaluacion;
  if (!ev) return;

  const v = obtenerVersionActiva();

  // Tabs de versión
  const tabsContainer = document.getElementById("version-tabs");
  tabsContainer.replaceChildren();
  for (const ver of ev.versiones) {
    const activa = ver.id === v.id;
    const btn = el(
      "button",
      activa
        ? "px-3 py-1.5 rounded-md text-xs font-medium bg-white text-slate-900 shadow-xs whitespace-nowrap shrink-0"
        : "px-3 py-1.5 rounded-md text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0",
      ver.nombre
    );
    btn.type = "button";
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", String(activa));
    btn.addEventListener("click", () => seleccionarVersion(ver.id));
    tabsContainer.appendChild(btn);
  }

  // Explicación dinámica de la versión activa
  document.getElementById("explain-version-id").textContent = v.nombre;
  document.getElementById("explain-version-cambio").textContent = v.cambio;
  document.getElementById("explain-version-params").textContent = `ngrams=${v.parametros.ngrams} · C=${v.parametros.C} · class_weight=${v.parametros.classWeight} · vocab=${v.parametros.tamanoVocabulario}`;
  document.getElementById("explain-version-quehace").textContent = v.queHace;
  document.getElementById("explain-version-leccion").textContent = v.leccion;

  // KPIs
  document.getElementById("kpi-exactitud").textContent = fmtPct.format(v.exactitud);
  document.getElementById("kpi-aciertos-texto").textContent = `Acertó ${v.aciertos} de ${v.total} mensajes`;
  document.getElementById("kpi-f1-macro").textContent = fmt2.format(v.f1Macro);
  document.getElementById("kpi-recall-critica").textContent = fmt2.format(v.exhaustividadCritica);
  document.getElementById("kpi-recall-sub").textContent = ev.claseCritica.nombre;
  document.getElementById("kpi-particion").textContent = `${ev.trazabilidad.particion.entrenamiento} / ${ev.trazabilidad.particion.validacion}`;
  document.getElementById("kpi-semilla").textContent = `Semilla ${ev.trazabilidad.particion.semilla} (train / val)`;

  // A · Tabla por clase
  document.getElementById("tabla-clases-version").textContent = v.nombre;
  document.getElementById("tabla-clases-resumen").textContent = `Exactitud ${v.aciertos}/${v.total} · F1 Macro ${fmt2.format(v.f1Macro)}`;
  const masDebil = [...v.porClase].sort((a, b) => a.f1 - b.f1)[0];
  document.getElementById("clases-lectura").textContent = `Lectura para clase: el promedio global es ${fmtPct.format(v.exactitud)}, pero «${masDebil.nombre}» obtiene ${fmt2.format(masDebil.f1)} de F1 (${fmt2.format(masDebil.exhaustividad)} de exhaustividad). Por eso analizamos cada clase.`;

  const tbodyClases = document.getElementById("tabla-clases-body");
  tbodyClases.replaceChildren();

  for (const c of v.porClase) {
    const esCritica = c.id === ev.claseCritica.id;
    const tr = el("tr", esCritica ? "bg-amber-50/50 hover:bg-amber-50/80" : "hover:bg-slate-50");

    const tdNombre = el("td", "px-5 py-3 font-medium text-slate-900");
    tdNombre.textContent = esCritica ? `${c.nombre} (crítica)` : c.nombre;
    tr.appendChild(tdNombre);

    tr.appendChild(el("td", "px-4 py-3 text-right font-mono tabular-nums text-slate-700", c.reales));
    tr.appendChild(el("td", "px-4 py-3 text-right font-mono tabular-nums text-slate-700", c.predichos));
    tr.appendChild(el("td", "px-4 py-3 text-right font-mono tabular-nums text-slate-900", fmt2.format(c.precision)));

    const recallClass =
      c.exhaustividad < 0.6
        ? "px-4 py-3 text-right font-mono tabular-nums font-semibold text-rose-700"
        : "px-4 py-3 text-right font-mono tabular-nums text-slate-900";
    tr.appendChild(el("td", recallClass, fmt2.format(c.exhaustividad)));
    tr.appendChild(el("td", "px-5 py-3 text-right font-mono tabular-nums font-medium text-slate-900", fmt2.format(c.f1)));

    tbodyClases.appendChild(tr);
  }

  // B · Matriz de confusión
  document.getElementById("matriz-lectura").textContent = describirMayorConfusion(v);
  renderMatrizConfusion(v);
  renderInspectorErrores(v);

  // C · Comparación 4 versiones
  const tbodyVersiones = document.getElementById("tabla-versiones-body");
  tbodyVersiones.replaceChildren();
  for (const ver of ev.versiones) {
    const activa = ver.id === v.id;
    const tr = el("tr", activa ? "bg-teal-50/60 cursor-pointer" : "hover:bg-slate-50 cursor-pointer");
    tr.addEventListener("click", () => seleccionarVersion(ver.id));

    const tdVer = el("td", "px-5 py-3 font-mono font-semibold text-slate-900 whitespace-nowrap");
    tdVer.textContent = activa ? `${ver.nombre} (activa)` : ver.nombre;
    tr.appendChild(tdVer);

    tr.appendChild(el("td", "px-4 py-3 text-slate-800 font-medium", ver.cambio));
    tr.appendChild(el("td", "px-4 py-3 text-xs text-slate-600 max-w-md", ver.leccion));
    tr.appendChild(el("td", "px-4 py-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap", `${ver.aciertos} de ${ver.total} (${fmtPct.format(ver.exactitud)})`));
    tr.appendChild(el("td", "px-4 py-3 text-right font-mono tabular-nums text-slate-900", fmt2.format(ver.exhaustividadCritica)));
    tr.appendChild(el("td", "px-5 py-3 text-right font-mono tabular-nums font-semibold text-slate-900", fmt2.format(ver.f1Macro)));
    tbodyVersiones.appendChild(tr);
  }

  // D · Glosario con ejemplos reales de la versión activa
  renderGlosario(v);

  // E · Trazabilidad
  renderTrazabilidad(v, ev.trazabilidad);

  // F · Conceptos matemáticos detallados
  renderConceptosDetallados(v, ev);
}

function renderGlosario(v) {
  document.getElementById("glosario-version").textContent = v.nombre;
  const tbody = document.getElementById("tabla-glosario-body");
  tbody.replaceChildren();

  const term = v.porClase.find((c) => c.id === "terminacion") || v.porClase[0];

  const filas = [
    {
      metrica: "Exactitud",
      pregunta: "¿Cuántos acertó de todos?",
      calculo: "aciertos / total",
      ejemplo: `${v.aciertos} / ${v.total} = ${fmtPct.format(v.exactitud)}`,
    },
    {
      metrica: "Precisión de una clase",
      pregunta: `Cuando predice «${term.nombre}», ¿cuántas veces acierta?`,
      calculo: "aciertos de esa clase / veces que dijo esa clase",
      ejemplo: `${term.aciertos} / ${term.predichos} = ${fmt2.format(term.precision)}`,
    },
    {
      metrica: "Exhaustividad (recall)",
      pregunta: `De todas las «${term.nombre}» reales, ¿cuántas encontró?`,
      calculo: "encontradas de esa clase / reales de esa clase",
      ejemplo: `${term.aciertos} / ${term.reales} = ${fmt2.format(term.exhaustividad)}`,
    },
    {
      metrica: "F1 macro",
      pregunta: "Un número que castiga si falla la precisión o la exhaustividad de cualquier clase",
      calculo: "promedio simple del F1 de cada clase",
      ejemplo: `Promedio de las ${v.porClase.length} clases = ${fmt2.format(v.f1Macro)}`,
    },
  ];

  for (const f of filas) {
    const tr = el("tr", "hover:bg-slate-50");
    tr.appendChild(el("td", "px-5 py-3 font-medium text-slate-900 whitespace-nowrap", f.metrica));
    tr.appendChild(el("td", "px-4 py-3 text-slate-700", f.pregunta));
    tr.appendChild(el("td", "px-4 py-3 font-mono text-xs text-slate-600", f.calculo));
    tr.appendChild(el("td", "px-5 py-3 font-mono text-xs text-teal-900 tabular-nums whitespace-nowrap", f.ejemplo));
    tbody.appendChild(tr);
  }
}

function nombreCortoClase(nombre) {
  const mapa = {
    "Requisitos y estudio": "Requisitos",
    "Contratos y renovaciones": "Contratos",
    "Cánones y pagos": "Pagos",
    "Mantenimiento y reparaciones": "Mantenim.",
    "Pólizas y mascotas": "Pólizas",
    "Terminación y devolución": "Terminac.",
    "Fuera de alcance": "Fuera alc.",
  };
  return mapa[nombre] || nombre.slice(0, 10);
}

function renderMatrizConfusion(v) {
  const tabla = document.getElementById("matriz-confusion");
  tabla.replaceChildren();

  const clases = v.matrizConfusion.clases;
  const celdas = v.matrizConfusion.celdas;

  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  headRow.appendChild(el("th", "p-2 text-left text-slate-500 font-medium border-b border-slate-200", "Real \\ Predicho"));
  for (const c of clases) {
    const th = el("th", "p-2 text-center text-slate-600 font-medium border-b border-slate-200 whitespace-nowrap", nombreCortoClase(c.nombre));
    th.title = c.nombre;
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);
  tabla.appendChild(thead);

  const tbody = document.createElement("tbody");
  clases.forEach((realC, rIdx) => {
    const tr = document.createElement("tr");
    const thRow = el("th", "p-2 text-left text-slate-700 font-medium border-b border-slate-100 whitespace-nowrap", nombreCortoClase(realC.nombre));
    thRow.title = realC.nombre;
    tr.appendChild(thRow);

    clases.forEach((predC, pIdx) => {
      const celda = celdas[rIdx][pIdx];
      const esDiag = rIdx === pIdx;
      const seleccionada = estado.celdaSeleccionada && estado.celdaSeleccionada.rIdx === rIdx && estado.celdaSeleccionada.pIdx === pIdx;

      const td = el("td", "p-1 border-b border-slate-100 text-center");
      let btnClass = "w-full min-w-[40px] h-9 rounded-md font-mono tabular-nums text-xs transition-colors ";

      if (esDiag) {
        btnClass += celda.count > 0 ? "bg-emerald-50 text-emerald-900 font-semibold hover:bg-emerald-100" : "bg-slate-50 text-slate-400";
      } else if (celda.count > 0) {
        btnClass += "bg-rose-50 text-rose-900 font-semibold hover:bg-rose-100";
      } else {
        btnClass += "text-slate-300";
      }

      if (seleccionada) {
        btnClass += " ring-2 ring-slate-900";
      }

      const btn = el("button", btnClass, String(celda.count));
      btn.type = "button";
      btn.title = `${realC.nombre} → ${predC.nombre}: ${celda.count}`;
      btn.addEventListener("click", () => {
        if (celda.count === 0) return;
        estado.celdaSeleccionada = { rIdx, pIdx };
        renderMatrizConfusion(v);
        renderInspectorErrores(v);
      });
      td.appendChild(btn);
      tr.appendChild(td);
    });

    tbody.appendChild(tr);
  });

  tabla.appendChild(tbody);
}

document.getElementById("btn-reset-inspector").addEventListener("click", () => {
  estado.celdaSeleccionada = null;
  const v = obtenerVersionActiva();
  renderMatrizConfusion(v);
  renderInspectorErrores(v);
});

function renderInspectorErrores(v) {
  const lista = document.getElementById("inspector-lista");
  const titulo = document.getElementById("inspector-titulo");
  const subtitulo = document.getElementById("inspector-subtitulo");
  const btnReset = document.getElementById("btn-reset-inspector");
  lista.replaceChildren();

  const clases = v.matrizConfusion.clases;
  const mapaNombres = new Map(clases.map((c) => [c.id, c.nombre]));

  let items = [];
  if (estado.celdaSeleccionada) {
    const { rIdx, pIdx } = estado.celdaSeleccionada;
    const celda = v.matrizConfusion.celdas[rIdx][pIdx];
    items = celda.ejemplos;
    titulo.textContent = `${clases[rIdx].nombre} → ${clases[pIdx].nombre}`;
    subtitulo.textContent = `${items.length} ${items.length === 1 ? "mensaje" : "mensajes"} en esta celda (${rIdx === pIdx ? "acierto" : "error de clasificación"})`;
    btnReset.classList.remove("hidden");
  } else {
    items = v.errores;
    titulo.textContent = `Clasificaciones erróneas en ${v.nombre} (${items.length})`;
    subtitulo.textContent = "Haz clic en una celda de la matriz para inspeccionar un cruce específico";
    btnReset.classList.add("hidden");
  }

  if (!items.length) {
    lista.appendChild(el("div", "p-5 text-sm text-slate-500", "No hubo errores de clasificación en esta selección."));
    return;
  }

  for (const item of items) {
    const row = el("div", "p-4 space-y-1.5");
    row.appendChild(el("p", "text-sm text-slate-900 leading-snug", item.texto));

    const meta = el("div", "flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono tabular-nums");
    meta.appendChild(el("span", "text-slate-600", `Real: ${mapaNombres.get(item.real) || item.real}`));
    meta.appendChild(el("span", "text-slate-300", "·"));
    meta.appendChild(
      el(
        "span",
        item.acierto ? "text-emerald-700 font-medium" : "text-rose-700 font-medium",
        `Predicho: ${mapaNombres.get(item.predicho) || item.predicho}`
      )
    );
    meta.appendChild(el("span", "text-slate-300", "·"));
    meta.appendChild(el("span", "text-slate-500", `Confianza: ${fmt2.format(item.confianza)}`));

    row.appendChild(meta);
    lista.appendChild(row);
  }
}

function renderTrazabilidad(v, traz) {
  document.getElementById("trazabilidad-version").textContent = v.nombre;
  const tbody = document.getElementById("tabla-trazabilidad-body");
  tbody.replaceChildren();

  const filas = [
    {
      que: "Datos y su huella",
      paraQue: "Saber exactamente qué archivo se usó: si cambia una fila, la huella cambia.",
      evidencia: `preguntas.json (${traz.datosHuella.datasetSha256.slice(0, 14)}…) · docs datos/ (${traz.datosHuella.documentosSha256.slice(0, 14)}…)`,
    },
    {
      que: "Partición y semilla",
      paraQue: "Que otra persona obtenga las mismas porciones de entrenamiento y validación.",
      evidencia: `Semilla ${traz.particion.semilla} · ${traz.particion.entrenamiento} entrenamiento / ${traz.particion.validacion} validación (${traz.particion.estrategia})`,
    },
    {
      que: "Parámetros",
      paraQue: "Repetir el entrenamiento con la misma configuración.",
      evidencia: `ngrams=${v.parametros.ngrams}, C=${v.parametros.C}, class_weight=${v.parametros.classWeight}, vocab=${v.parametros.tamanoVocabulario}, epocas=${v.parametros.epocas}`,
    },
    {
      que: "Versiones de las bibliotecas",
      paraQue: "Explicar por qué un resultado puede cambiar en otro equipo.",
      evidencia: `Node ${traz.versionesEntorno.node} · ${traz.versionesEntorno.plataforma} · express ${traz.versionesEntorno.dependencias.express || "instalado"}`,
    },
    {
      que: "Métricas, con las de cada clase",
      paraQue: "No depender solo del promedio.",
      evidencia: `Exactitud ${v.aciertos}/${v.total} (${fmtPct.format(v.exactitud)}) · F1 macro ${fmt2.format(v.f1Macro)} · ${v.porClase.length} clases registradas`,
    },
    {
      que: "Artefactos y el único cambio",
      paraQue: "Guardar modelo, predicciones y qué se cambió respecto a la versión anterior.",
      evidencia: `Cambio en ${v.nombre}: «${v.cambio}» (${v.predicciones.length} predicciones listas para exportar)`,
    },
  ];

  for (const f of filas) {
    const tr = el("tr", "hover:bg-slate-50");
    tr.appendChild(el("td", "px-5 py-3 font-medium text-slate-900 whitespace-nowrap", f.que));
    tr.appendChild(el("td", "px-4 py-3 text-slate-600", f.paraQue));
    tr.appendChild(el("td", "px-5 py-3 font-mono text-xs text-slate-700", f.evidencia));
    tbody.appendChild(tr);
  }
}

function renderConceptosDetallados(v, ev) {
  const tabsContainer = document.getElementById("concept-tabs");
  const contentContainer = document.getElementById("concept-content");
  if (!tabsContainer || !contentContainer) return;

  const temas = [
    { id: "todos", label: "Todos los conceptos" },
    { id: "exactitud_f1", label: "Exactitud y F1" },
    { id: "parametro_c", label: "Parámetro C" },
    { id: "bigramas", label: "Bigramas" },
    { id: "balanced", label: "Weight Balanced N/(K·Nc)" },
  ];

  tabsContainer.replaceChildren();
  for (const t of temas) {
    const activo = estado.temaConcepto === t.id;
    const btn = el(
      "button",
      activo
        ? "px-3 py-1.5 rounded-md text-xs font-medium bg-white text-slate-900 shadow-xs whitespace-nowrap shrink-0"
        : "px-3 py-1.5 rounded-md text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0",
      t.label
    );
    btn.type = "button";
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", String(activo));
    btn.addEventListener("click", () => {
      estado.temaConcepto = t.id;
      renderConceptosDetallados(v, ev);
    });
    tabsContainer.appendChild(btn);
  }

  contentContainer.replaceChildren();
  const mostrar = (id) => estado.temaConcepto === "todos" || estado.temaConcepto === id;

  const v1 = ev.versiones.find((x) => x.id === "v1") || v;
  const v2 = ev.versiones.find((x) => x.id === "v2") || v;
  const v3 = ev.versiones.find((x) => x.id === "v3") || v;
  const v4 = ev.versiones.find((x) => x.id === "v4") || v;
  const term = v.porClase.find((c) => c.id === "terminacion") || v.porClase[0];

  // 1. Exactitud y F1 / F1 Macro
  if (mostrar("exactitud_f1")) {
    const bloque = el("section", "space-y-4 pb-6 border-b border-slate-200");
    bloque.appendChild(el("h4", "font-display text-base font-semibold text-slate-900", "1. Exactitud, F1 y F1 Macro: por qué el promedio simple no basta"));

    const grid = el("div", "grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm");

    const colEx = el("div", "p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2");
    colEx.appendChild(el("p", "font-display font-semibold text-slate-900", "Exactitud (Accuracy)"));
    colEx.appendChild(
      el(
        "p",
        "text-xs text-slate-700 leading-relaxed",
        "Mide qué proporción del total de mensajes de validación clasificó bien el modelo: aciertos / total. Trata todos los errores por igual sin importar de qué clase vengan."
      )
    );
    colEx.appendChild(
      el(
        "p",
        "font-mono text-xs text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 tabular-nums",
        `En ${v.nombre}: ${v.aciertos} / ${v.total} = ${fmtPct.format(v.exactitud)} (${v.total - v.aciertos} errores)`
      )
    );
    colEx.appendChild(
      el(
        "p",
        "text-xs text-slate-600 leading-relaxed",
        `Riesgo del desbalance: en v1 la exactitud ya era ${fmtPct.format(v1.exactitud)} (${v1.aciertos}/${v1.total}), pero escondía que la clase minoritaria Terminación tenía 0,00 de exhaustividad (no detectó ninguno de sus 8 casos).`
      )
    );
    grid.appendChild(colEx);

    const colF1 = el("div", "p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2");
    colF1.appendChild(el("p", "font-display font-semibold text-slate-900", "F1 (media armónica) y F1 Macro"));
    colF1.appendChild(
      el(
        "p",
        "text-xs text-slate-700 leading-relaxed",
        "El F1 de una clase combina Precisión (P) y Exhaustividad (R) con la media armónica: F1 = 2 · P · R / (P + R). A diferencia del promedio aritmético, la media armónica se desploma si cualquiera de las dos falla (si P=1,00 y R=0,10, el promedio simple daría 0,55, pero F1 da 0,18)."
      )
    );
    colF1.appendChild(
      el(
        "p",
        "font-mono text-xs text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 tabular-nums",
        `En ${v.nombre} para Terminación: 2 · ${fmt2.format(term.precision)} · ${fmt2.format(term.exhaustividad)} / (${fmt2.format(term.precision)} + ${fmt2.format(term.exhaustividad)}) = ${fmt2.format(term.f1)} · F1 Macro = ${fmt2.format(v.f1Macro)}`
      )
    );
    colF1.appendChild(
      el(
        "p",
        "text-xs text-slate-600 leading-relaxed",
        `F1 Macro promedia los ${v.porClase.length} puntajes F1 dando el mismo voto (1/${v.porClase.length}) a cada clase sin importar su tamaño. Así pasó de ${fmt2.format(v1.f1Macro)} en v1 a ${fmt2.format(v4.f1Macro)} en v4.`
      )
    );
    grid.appendChild(colF1);

    bloque.appendChild(grid);
    contentContainer.appendChild(bloque);
  }

  // 2. Parámetro C
  if (mostrar("parametro_c")) {
    const bloque = el("section", "space-y-3 pb-6 border-b border-slate-200");
    bloque.appendChild(el("h4", "font-display text-base font-semibold text-slate-900", "2. Parámetro C: inverso de la fuerza de regularización L2"));
    bloque.appendChild(
      el(
        "p",
        "text-sm text-slate-700 leading-relaxed",
        "En Regresión Logística Multinomial, la función de costo suma el error de clasificación más una penalización sobre el tamaño de los pesos W: Costo = Error logístico + (0,025 / C) · ||W||². Como C divide a la penalización, un C pequeño frena el modelo y un C grande le deja aprender señales específicas."
      )
    );
    const gridC = el("div", "grid grid-cols-1 md:grid-cols-2 gap-4 text-xs");
    const c1 = el("div", "p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5");
    c1.appendChild(el("p", "font-mono font-semibold text-slate-900", `C = 1 (v1) → penalización L2 = 0,0250`));
    c1.appendChild(
      el(
        "p",
        "text-slate-600 leading-relaxed",
        `Obliga a que los pesos W permanezcan pequeños (subajuste / underfitting). Las probabilidades Softmax salen planas y dominan las clases con más ejemplos: ${v1.aciertos}/${v1.total} aciertos y Terminación en ${fmt2.format(v1.exhaustividadCritica)}.`
      )
    );
    gridC.appendChild(c1);

    const c2 = el("div", "p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5");
    c2.appendChild(el("p", "font-mono font-semibold text-teal-900", `C = 10 (v2–v4) → penalización L2 = 0,0025`));
    c2.appendChild(
      el(
        "p",
        "text-slate-600 leading-relaxed",
        `Reduce 10 veces el freno sobre los pesos. Palabras clave del dominio («preaviso», «sifon», «codeudor», «mora») toman fuerza real: v2 sube de ${v1.aciertos} a ${v2.aciertos} aciertos y Terminación sube a ${fmt2.format(v2.exhaustividadCritica)}.`
      )
    );
    gridC.appendChild(c2);

    bloque.appendChild(gridC);
    contentContainer.appendChild(bloque);
  }

  // 3. Bigramas
  if (mostrar("bigramas")) {
    const bloque = el("section", "space-y-3 pb-6 border-b border-slate-200");
    bloque.appendChild(el("h4", "font-display text-base font-semibold text-slate-900", "3. Bigramas (ngrams = 2): palabras sueltas frente a pares de palabras"));
    bloque.appendChild(
      el(
        "p",
        "text-sm text-slate-700 leading-relaxed",
        "Con unigramas (v1 y v2), el modelo ve cada palabra por separado y pierde el orden. Con bigramas (v3 y v4), además de las palabras sueltas se agregan pares consecutivos después de limpiar stopwords, capturando frases con significado propio en arrendamientos."
      )
    );

    const gridB = el("div", "grid grid-cols-1 md:grid-cols-3 gap-4 text-xs");
    const b1 = el("div", "p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5");
    b1.appendChild(el("p", "font-semibold text-slate-900", "Ejemplos en nuestro dominio"));
    b1.appendChild(
      el(
        "p",
        "font-mono text-slate-700 leading-relaxed",
        "cobro_doble (Pagos) · estudi_credit (Requisitos) · preavi_meses (Terminación) · fuga_agua (Mantenimiento)"
      )
    );
    gridB.appendChild(b1);

    const b2 = el("div", "p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5");
    b2.appendChild(el("p", "font-semibold text-slate-900", "Regla de higiene (df >= 2)"));
    b2.appendChild(
      el(
        "p",
        "text-slate-600 leading-relaxed",
        `Solo incluimos bigramas que aparecen al menos 2 veces en entrenamiento (${v2.parametros.tamanoVocabulario} términos en v2 → ${v3.parametros.tamanoVocabulario} en v3). Si un par sale una única vez, se descarta para no meter ruido.`
      )
    );
    gridB.appendChild(b2);

    const b3 = el("div", "p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5");
    b3.appendChild(el("p", "font-semibold text-slate-900", "Por qué v3 bajó 1 acierto frente a v2"));
    b3.appendChild(
      el(
        "p",
        "text-slate-600 leading-relaxed",
        `Como cada vector TF-IDF se normaliza a longitud L2 = 1, añadir muchas columnas en un corpus pequeño (132 mensajes) reparte el peso entre más dimensiones (${v2.aciertos}/${v2.total} → ${v3.aciertos}/${v3.total}) hasta equilibrar las clases en v4.`
      )
    );
    gridB.appendChild(b3);

    bloque.appendChild(gridB);
    contentContainer.appendChild(bloque);
  }

  // 4. class_weight: balanced y N / (K · Nc)
  if (mostrar("balanced")) {
    const bloque = el("section", "space-y-4");
    bloque.appendChild(el("h4", "font-display text-base font-semibold text-slate-900", "4. class_weight: balanced y la fórmula N / (K · Nc)"));
    bloque.appendChild(
      el(
        "p",
        "text-sm text-slate-700 leading-relaxed",
        "Cuando una clase tiene más ejemplos de entrenamiento que otra, el gradiente presta más atención a la clase frecuente. Con class_weight = «balanced», cada ejemplo de la clase c multiplica su error por el peso w_c = N / (K · Nc), donde N es el total de ejemplos de entrenamiento, K es el número de clases y Nc es la cantidad de ejemplos de esa clase."
      )
    );

    const part = ev.trazabilidad.particion;
    const formulaStrip = el("div", "grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono tabular-nums");
    formulaStrip.appendChild(el("div", "p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-800", `N (total entrenamiento) = ${part.entrenamiento}`));
    formulaStrip.appendChild(el("div", "p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-800", `K (número de clases) = ${part.numClases || ev.clases.length}`));
    formulaStrip.appendChild(el("div", "p-3 rounded-lg bg-slate-50 border border-slate-200 text-teal-900 font-semibold", `Fórmula: w_c = ${part.entrenamiento} / (${part.numClases || ev.clases.length} · Nc)`));
    bloque.appendChild(formulaStrip);

    // Tabla en vivo con cada clase real
    const wrapTabla = el("div", "border border-slate-200 rounded-xl overflow-x-auto");
    const tabla = el("table", "w-full text-xs sm:text-sm text-left");
    const thead = el("thead", "bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600");
    const trH = document.createElement("tr");
    ["Clase (entrenamiento)", "Mensajes (Nc)", "Cálculo N / (K · Nc)", "Peso sin balanceo (v1–v3)", "Peso balanced (v4)", "Efecto en el gradiente"].forEach((h, i) => {
      trH.appendChild(el("th", i >= 1 && i <= 4 ? "px-4 py-2.5 text-right" : "px-4 py-2.5", h));
    });
    thead.appendChild(trH);
    tabla.appendChild(thead);

    const tbody = el("tbody", "divide-y divide-slate-100");
    const K = part.numClases || ev.clases.length;
    for (const fila of part.pesosClasesDetalle || []) {
      const esCritica = fila.id === ev.claseCritica.id;
      const tr = el("tr", esCritica ? "bg-amber-50/50" : "hover:bg-slate-50");
      tr.appendChild(el("td", "px-4 py-2.5 font-medium text-slate-900", esCritica ? `${fila.nombre} (minoritaria)` : fila.nombre));
      tr.appendChild(el("td", "px-4 py-2.5 text-right font-mono tabular-nums text-slate-700", fila.nc));
      tr.appendChild(el("td", "px-4 py-2.5 text-right font-mono tabular-nums text-slate-600", `${part.entrenamiento} / (${K} · ${fila.nc})`));
      tr.appendChild(el("td", "px-4 py-2.5 text-right font-mono tabular-nums text-slate-600", fmt2.format(fila.pesoNone)));
      tr.appendChild(el("td", "px-4 py-2.5 text-right font-mono tabular-nums font-semibold text-teal-900", fmt2.format(fila.pesoBalanced)));

      const pctRel = Math.round((fila.pesoBalanced - 1) * 100);
      const efecto = pctRel > 0 ? `+${pctRel}% de peso por error` : pctRel < 0 ? `${pctRel}% de peso por error` : "Peso neutro";
      tr.appendChild(el("td", "px-4 py-2.5 text-xs text-slate-600", efecto));
      tbody.appendChild(tr);
    }
    tabla.appendChild(tbody);
    wrapTabla.appendChild(tabla);
    bloque.appendChild(wrapTabla);

    bloque.appendChild(
      el(
        "p",
        "text-xs text-slate-600 leading-relaxed",
        `Resultado real de aplicar w_c = N/(K·Nc) entre v3 y v4: al subir el peso de Terminación y Pólizas de 1,00 a 1,18 y bajar Pagos a 0,86, la exhaustividad de Terminación saltó de ${fmt2.format(v3.exhaustividadCritica)} a ${fmt2.format(v4.exhaustividadCritica)} y el F1 Macro subió a ${fmt2.format(v4.f1Macro)}.`
      )
    );

    contentContainer.appendChild(bloque);
  }
}

function descargarArtefacto() {
  if (!estado.evaluacion) return;
  const v = obtenerVersionActiva();
  const payload = {
    version: v.nombre,
    unicoCambio: v.cambio,
    explicacion: {
      queHace: v.queHace,
      leccion: v.leccion,
    },
    generadoEn: estado.evaluacion.generadoEn,
    parametros: v.parametros,
    trazabilidad: estado.evaluacion.trazabilidad,
    metricas: {
      aciertos: v.aciertos,
      total: v.total,
      exactitud: v.exactitud,
      f1Macro: v.f1Macro,
      exhaustividadCritica: v.exhaustividadCritica,
      porClase: v.porClase,
    },
    matrizConfusion: v.matrizConfusion.celdas.map((fila) => fila.map((c) => c.count)),
    predicciones: v.predicciones,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `artefacto-${v.nombre}-arrendamientos.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

document.getElementById("btn-export-artifact").addEventListener("click", descargarArtefacto);

// Probador interactivo en las 4 versiones
const probeForm = document.getElementById("probe-form");
const probeInput = document.getElementById("probe-input");
const probeResults = document.getElementById("probe-results");

probeForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const texto = probeInput.value.trim();
  if (texto.length < 3) return;

  try {
    const r = await fetch("/api/evaluacion/probar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ texto }),
    });
    const d = await r.json();
    if (!r.ok) return;

    probeResults.replaceChildren();
    probeResults.classList.remove("hidden");

    for (const res of d.resultados) {
      const card = el("div", "p-3.5 rounded-lg border border-slate-200 bg-slate-50 space-y-2");
      const head = el("div", "flex items-center justify-between gap-2");
      head.appendChild(el("span", "font-mono text-xs font-semibold text-slate-900", res.version));
      head.appendChild(el("span", "font-mono text-xs text-slate-600 tabular-nums", `Confianza ${fmt2.format(res.confianza)}`));
      card.appendChild(head);

      card.appendChild(el("p", "text-sm font-semibold text-teal-900", res.claseNombre));
      card.appendChild(el("p", "text-xs text-slate-600 leading-snug", res.cambio));

      const tokensTxt = res.tokensDetectados?.length ? res.tokensDetectados.join(", ") : "ninguno";
      card.appendChild(el("p", "font-mono text-[11px] text-slate-500 break-words pt-1 border-t border-slate-200", `Tokens: ${tokensTxt}`));

      probeResults.appendChild(card);
    }
  } catch (err) {
    console.error(err);
  }
});

// Base documental
async function cargarDocumentos() {
  try {
    const r = await fetch("/api/documentos");
    if (!r.ok) throw new Error("Error cargando documentos");
    const d = await r.json();
    estado.documentos = d.documentos;
    renderDocumentos();
  } catch (err) {
    console.error(err);
  }
}

function renderDocumentos() {
  const grid = document.getElementById("documentos-grid");
  grid.replaceChildren();

  for (const doc of estado.documentos || []) {
    const card = el("article", "bg-white border border-slate-200 rounded-xl p-5 space-y-3");
    const header = el("div", "space-y-1");
    header.appendChild(el("h3", "font-display text-base font-semibold text-slate-900", doc.titulo));
    const meta = el("div", "flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums");
    meta.appendChild(el("span", "", doc.archivo));
    meta.appendChild(el("span", "text-slate-300", "·"));
    meta.appendChild(el("span", "", `${doc.palabras} palabras`));
    meta.appendChild(el("span", "text-slate-300", "·"));
    meta.appendChild(el("span", "", `${doc.trozos} fragmentos`));
    header.appendChild(meta);
    card.appendChild(header);

    const cuerpo = el(
      "pre",
      "text-xs sm:text-sm text-slate-700 whitespace-pre-wrap font-sans leading-relaxed max-h-64 overflow-y-auto border-t border-slate-100 pt-3",
      doc.contenido.replace(/^#\s+.+\n+/, "")
    );
    card.appendChild(cuerpo);
    grid.appendChild(card);
  }
}

// Inicialización
renderPromptsIniciales();
cargarEvaluacion();
