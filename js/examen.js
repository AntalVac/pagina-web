/*
 * AntalVac - Test de práctica conectado al banco de preguntas.
 * El banco banco_preguntas.js debe cargarse antes que este archivo.
 *
 * Ajustes rápidos:
 *   NUM_PREGUNTAS_TEST: preguntas aleatorias por intento.
 *   DURACION_SEGUNDOS: duración del test.
 *   MINIMO_APTO: número mínimo de aciertos.
 */
let cantidadPreguntasTest = 25;
let DURACION_SEGUNDOS = 15 * 60;
const PORCENTAJE_MINIMO_APTO = 0.70; // 70 % de aciertos para esta práctica.

if (!Array.isArray(bancoPreguntas) || bancoPreguntas.length === 0) {
    throw new Error("No se ha cargado el banco de preguntas. Comprueba la ruta de banco_preguntas.js.");
}

let preguntas = [];
let preguntaActual = 0;
let respuestasUsuario = [];
let segundosRestantes = DURACION_SEGUNDOS;
let temporizador = null;
let examenFinalizado = false;
let instanteInicio = null;

const pantallaConfiguracion = document.getElementById("pantalla-configuracion");
const selectorCantidad = document.getElementById("cantidad-preguntas");
const textoConfiguracion = document.getElementById("texto-configuracion");
const btnComenzar = document.getElementById("btn-comenzar");
const btnCambiarTest = document.getElementById("btn-cambiar-test");
const pantallaExamen = document.getElementById("pantalla-examen");
const pantallaResultado = document.getElementById("pantalla-resultado");
const numeroPregunta = document.getElementById("numero-pregunta");
const textoPregunta = document.getElementById("texto-pregunta");
const respuestas = document.getElementById("respuestas");
const preguntaActualTexto = document.getElementById("pregunta-actual-texto");
const barraProgreso = document.getElementById("barra-progreso");
const navegadorPreguntas = document.getElementById("navegador-preguntas");
const cronometro = document.getElementById("cronometro");
const barraTiempo = document.getElementById("barra-tiempo");
const cronometroCard = document.getElementById("cronometro-card");
const btnAnterior = document.getElementById("btn-anterior");
const btnSiguiente = document.getElementById("btn-siguiente");
const btnFinalizar = document.getElementById("btn-finalizar");
const btnRepetir = document.getElementById("btn-repetir");

function mezclarCopia(lista) {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
}

function calcularMinimoApto(cantidad) {
    return Math.ceil(cantidad * PORCENTAJE_MINIMO_APTO);
}

function calcularDuracion(cantidad) {
    // 30 segundos por pregunta, con un mínimo de 15 minutos.
    return Math.max(15 * 60, cantidad * 30);
}

function actualizarResumenConfiguracion() {
    const cantidad = Number(selectorCantidad.value);
    const duracion = calcularDuracion(cantidad);
    const minutos = Math.round(duracion / 60);
    const minimo = calcularMinimoApto(cantidad);
    textoConfiguracion.textContent =
        `El test tendrá ${cantidad} preguntas, aproximadamente ${minutos} minutos y necesitarás ${minimo} aciertos (${Math.round(PORCENTAJE_MINIMO_APTO * 100)} %) para superarlo.`;
}

function prepararPreguntas() {
    const cantidadSolicitada = Number(selectorCantidad.value);
    cantidadPreguntasTest = Math.min(cantidadSolicitada, bancoPreguntas.length);
    DURACION_SEGUNDOS = calcularDuracion(cantidadPreguntasTest);
    preguntas = mezclarCopia(bancoPreguntas).slice(0, cantidadPreguntasTest);
    preguntaActual = 0;
    respuestasUsuario = Array(preguntas.length).fill(null);
    segundosRestantes = DURACION_SEGUNDOS;
    examenFinalizado = false;
    instanteInicio = Date.now();

    const criterio = document.querySelector(".criterio strong");
    if (criterio) criterio.textContent = `${calcularMinimoApto(preguntas.length)} aciertos de ${preguntas.length}`;
    const textoProgreso = document.getElementById("pregunta-actual-texto");
    if (textoProgreso) textoProgreso.textContent = `Pregunta 1 de ${preguntas.length}`;
    const etiquetaTiempo = document.querySelector(".cronometro-card small");
    if (etiquetaTiempo) etiquetaTiempo.textContent = `El test finalizará automáticamente al llegar a 00:00. Duración: ${Math.round(DURACION_SEGUNDOS / 60)} minutos.`;
}

function mostrarPregunta() {
    const pregunta = preguntas[preguntaActual];
    if (!pregunta) return;

    numeroPregunta.textContent = String(preguntaActual + 1);
    preguntaActualTexto.textContent = `Pregunta ${preguntaActual + 1} de ${preguntas.length}`;
    textoPregunta.textContent = pregunta.pregunta;
    barraProgreso.style.width = `${((preguntaActual + 1) / preguntas.length) * 100}%`;

    respuestas.replaceChildren();
    pregunta.respuestas.forEach((texto, indice) => {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "respuesta";
        boton.setAttribute("role", "radio");
        boton.setAttribute("aria-checked", respuestasUsuario[preguntaActual] === indice ? "true" : "false");

        const circulo = document.createElement("span");
        circulo.className = "respuesta-radio";
        circulo.setAttribute("aria-hidden", "true");

        const letra = document.createElement("span");
        letra.className = "respuesta-letra";
        letra.textContent = String.fromCharCode(65 + indice);

        const textoRespuesta = document.createElement("span");
        textoRespuesta.className = "respuesta-texto";
        textoRespuesta.textContent = texto;

        boton.append(circulo, letra, textoRespuesta);
        if (respuestasUsuario[preguntaActual] === indice) boton.classList.add("seleccionada");
        boton.addEventListener("click", () => seleccionarRespuesta(indice));
        respuestas.appendChild(boton);
    });

    btnAnterior.disabled = preguntaActual === 0;
    btnSiguiente.textContent = preguntaActual === preguntas.length - 1 ? "Ver resultado →" : "Siguiente →";
    actualizarNavegador();
}

function seleccionarRespuesta(indice) {
    if (examenFinalizado) return;
    respuestasUsuario[preguntaActual] = indice;
    mostrarPregunta();
}

function actualizarNavegador() {
    navegadorPreguntas.replaceChildren();
    preguntas.forEach((_, indice) => {
        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "nav-pregunta";
        boton.textContent = String(indice + 1);
        boton.setAttribute("aria-label", `Ir a la pregunta ${indice + 1}`);
        if (indice === preguntaActual) boton.classList.add("actual");
        if (respuestasUsuario[indice] !== null) boton.classList.add("respondida");
        boton.addEventListener("click", () => {
            if (examenFinalizado) return;
            preguntaActual = indice;
            mostrarPregunta();
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
        navegadorPreguntas.appendChild(boton);
    });
}

function formatearTiempo(segundos) {
    const valor = Math.max(0, segundos);
    const minutos = Math.floor(valor / 60).toString().padStart(2, "0");
    const segundosLocal = (valor % 60).toString().padStart(2, "0");
    return `${minutos}:${segundosLocal}`;
}

function actualizarCronometro() {
    cronometro.textContent = formatearTiempo(segundosRestantes);
    barraTiempo.style.width = `${(segundosRestantes / DURACION_SEGUNDOS) * 100}%`;
    cronometroCard.classList.toggle("urgente", segundosRestantes <= 60);
}

function iniciarCronometro() {
    clearInterval(temporizador);
    temporizador = setInterval(() => {
        if (segundosRestantes <= 0) {
            clearInterval(temporizador);
            finalizarExamen(true);
            return;
        }
        segundosRestantes--;
        actualizarCronometro();
    }, 1000);
}

function añadirLineaRevision(contenedor, clase, texto) {
    const linea = document.createElement("div");
    linea.className = `revision-respuesta ${clase}`;
    linea.textContent = texto;
    contenedor.appendChild(linea);
}

function finalizarExamen(automatico = false) {
    if (examenFinalizado) return;

    const sinResponder = respuestasUsuario.filter(respuesta => respuesta === null).length;
    if (!automatico && sinResponder > 0) {
        const confirmar = window.confirm(`Todavía tienes ${sinResponder} pregunta(s) sin responder. ¿Quieres finalizar el test?`);
        if (!confirmar) return;
    }

    examenFinalizado = true;
    clearInterval(temporizador);

    let aciertos = 0;
    preguntas.forEach((pregunta, indice) => {
        if (respuestasUsuario[indice] === pregunta.correcta) aciertos++;
    });

    const porcentaje = Math.round((aciertos / preguntas.length) * 100);
    const tiempoEmpleado = Math.max(0, Math.floor((Date.now() - instanteInicio) / 1000));
    const minimoApto = calcularMinimoApto(preguntas.length);
    const apto = aciertos >= minimoApto;

    document.getElementById("resultado-icono").textContent = apto ? "✓" : "×";
    document.getElementById("resultado-titulo").textContent = apto ? "APTO" : "NO APTO";
    document.getElementById("resultado-subtitulo").textContent = automatico
        ? "El tiempo se ha agotado y el test se ha corregido automáticamente."
        : apto ? "Has superado el test de práctica." : "No has alcanzado el mínimo de aciertos en esta práctica.";
    document.getElementById("resultado-aciertos").textContent = `${aciertos} / ${preguntas.length}`;
    document.getElementById("resultado-porcentaje").textContent = `${porcentaje} %`;
    document.getElementById("resultado-tiempo").textContent = formatearTiempo(tiempoEmpleado);
    const criterioResultado = document.querySelector(".criterio strong");
    if (criterioResultado) criterioResultado.textContent = `${minimoApto} aciertos de ${preguntas.length}`;

    const resultadoCard = document.querySelector(".resultado-card");
    resultadoCard.classList.toggle("no-apto", !apto);

    const revision = document.getElementById("revision");
    revision.replaceChildren();
    preguntas.forEach((pregunta, indice) => {
        const respuestaUsuario = respuestasUsuario[indice];
        const correcta = respuestaUsuario === pregunta.correcta;

        const item = document.createElement("article");
        item.className = "revision-item";

        const titulo = document.createElement("div");
        titulo.className = "revision-pregunta";
        titulo.textContent = `${indice + 1}. ${pregunta.pregunta}`;
        item.appendChild(titulo);

        const respuestaTexto = respuestaUsuario === null
            ? "Sin responder"
            : `${String.fromCharCode(65 + respuestaUsuario)}. ${pregunta.respuestas[respuestaUsuario]}`;
        añadirLineaRevision(item, correcta ? "correcta" : "incorrecta", `${correcta ? "✓" : "✗"} Tu respuesta: ${respuestaTexto}`);

        if (!correcta) {
            const correctaTexto = `${String.fromCharCode(65 + pregunta.correcta)}. ${pregunta.respuestas[pregunta.correcta]}`;
            añadirLineaRevision(item, "correcta", `✓ Respuesta correcta: ${correctaTexto}`);
        }

        if (pregunta.explicacion) {
            const explicacion = document.createElement("div");
            explicacion.className = "revision-explicacion";
            explicacion.textContent = pregunta.explicacion;
            item.appendChild(explicacion);
        }

        if (pregunta.codigo) {
            const codigo = document.createElement("small");
            codigo.className = "revision-codigo";
            codigo.textContent = `Código: ${pregunta.codigo}`;
            item.appendChild(codigo);
        }
        revision.appendChild(item);
    });

    pantallaExamen.classList.add("oculto");
    pantallaResultado.classList.remove("oculto");
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function iniciarExamen() {
    prepararPreguntas();
    pantallaConfiguracion.classList.add("oculto");
    pantallaResultado.classList.add("oculto");
    pantallaExamen.classList.remove("oculto");
    actualizarCronometro();
    mostrarPregunta();
    iniciarCronometro();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function reiniciarExamen() {
    iniciarExamen();
}

function volverAConfiguracion() {
    clearInterval(temporizador);
    examenFinalizado = true;
    pantallaResultado.classList.add("oculto");
    pantallaExamen.classList.add("oculto");
    pantallaConfiguracion.classList.remove("oculto");
    actualizarResumenConfiguracion();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

btnAnterior.addEventListener("click", () => {
    if (!examenFinalizado && preguntaActual > 0) {
        preguntaActual--;
        mostrarPregunta();
        window.scrollTo({ top: 0, behavior: "smooth" });
    }
});

btnSiguiente.addEventListener("click", () => {
    if (examenFinalizado) return;
    if (preguntaActual < preguntas.length - 1) {
        preguntaActual++;
        mostrarPregunta();
        window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
        finalizarExamen();
    }
});

btnFinalizar.addEventListener("click", () => finalizarExamen(false));
btnRepetir.addEventListener("click", reiniciarExamen);
btnCambiarTest.addEventListener("click", volverAConfiguracion);
selectorCantidad.addEventListener("change", actualizarResumenConfiguracion);
btnComenzar.addEventListener("click", iniciarExamen);

// Al entrar en la página, el alumno elige primero el tamaño del test.
pantallaExamen.classList.add("oculto");
pantallaResultado.classList.add("oculto");
actualizarResumenConfiguracion();
