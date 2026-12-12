
/*
 * AntalVac - Motor de examen conectado a Supabase.
 * Sustituye el motor que corregía las respuestas en el navegador.
 * Requiere que ../js/supabase-config.js cree el cliente global "cliente".
 */
(() => {
    "use strict";

    const PORCENTAJE_MINIMO_APTO = 0.70;
    const DURACION_MINIMA_SEGUNDOS = 15 * 60;
    const SEGUNDOS_POR_PREGUNTA = 30;

    const $ = (id) => document.getElementById(id);
    const pantallaConfiguracion = $("pantalla-configuracion");
    const selectorCantidad = $("cantidad-preguntas");
    const textoConfiguracion = $("texto-configuracion");
    const btnComenzar = $("btn-comenzar");
    const btnCambiarTest = $("btn-cambiar-test");
    const pantallaExamen = $("pantalla-examen");
    const pantallaResultado = $("pantalla-resultado");
    const numeroPregunta = $("numero-pregunta");
    const textoPregunta = $("texto-pregunta");
    const respuestas = $("respuestas");
    const preguntaActualTexto = $("pregunta-actual-texto");
    const barraProgreso = $("barra-progreso");
    const navegadorPreguntas = $("navegador-preguntas");
    const cronometro = $("cronometro");
    const barraTiempo = $("barra-tiempo");
    const cronometroCard = $("cronometro-card");
    const btnAnterior = $("btn-anterior");
    const btnSiguiente = $("btn-siguiente");
    const btnFinalizar = $("btn-finalizar");
    const btnRepetir = $("btn-repetir");

    let preguntas = [];
    let preguntaActual = 0;
    let respuestasUsuario = [];
    let intentoId = null;
    let duracionSegundos = DURACION_MINIMA_SEGUNDOS;
    let finLocalMs = null;
    let temporizador = null;
    let examenFinalizado = false;
    let finalizando = false;
    let guardadosPendientes = new Map();
    const erroresGuardado = new Map();

    function comprobarCliente() {
        if (typeof cliente === "undefined" || !cliente.auth || !cliente.rpc) {
            throw new Error("No se ha inicializado Supabase. Comprueba js/supabase-config.js.");
        }
    }

    function calcularMinimoApto(cantidad) {
        return Math.ceil(cantidad * PORCENTAJE_MINIMO_APTO);
    }

    function calcularDuracionLocal(cantidad) {
        return Math.max(DURACION_MINIMA_SEGUNDOS, cantidad * SEGUNDOS_POR_PREGUNTA);
    }

    function actualizarResumenConfiguracion() {
        const cantidad = Number(selectorCantidad.value);
        const duracion = calcularDuracionLocal(cantidad);
        const minimo = calcularMinimoApto(cantidad);
        textoConfiguracion.textContent =
            `El test tendrá ${cantidad} preguntas, aproximadamente ${Math.round(duracion / 60)} minutos y necesitarás ${minimo} aciertos (70 %) para superarlo.`;
    }

    function formatearTiempo(segundos) {
        const valor = Math.max(0, Math.floor(segundos));
        return `${String(Math.floor(valor / 60)).padStart(2, "0")}:${String(valor % 60).padStart(2, "0")}`;
    }

    function mostrarError(mensaje) {
        window.alert(mensaje || "Ha ocurrido un error. Inténtalo de nuevo.");
    }

    function normalizarPregunta(raw) {
        // start_exam devuelve los alias históricos del motor AntalVac.
        const opciones = raw.respuestas ?? raw.options;
        const enunciado = raw.pregunta ?? raw.question;
        const codigo = raw.codigo ?? raw.question_id;
        if (!codigo || !enunciado || !Array.isArray(opciones) || opciones.length !== 4) {
            throw new Error("Supabase ha devuelto una pregunta con un formato no válido.");
        }
        return {
            codigo: String(codigo),
            categoria: raw.categoria ?? raw.category ?? "",
            pregunta: String(enunciado),
            respuestas: opciones.map(String),
            explicacion: raw.explicacion ?? raw.explanation ?? "",
            norma: raw.norma ?? "",
            referenciaDoctrinal: raw.referenciaDoctrinal ?? raw.doctrinal_reference ?? ""
        };
    }

    async function iniciarExamen() {
        if (finalizando || btnComenzar.disabled || (intentoId && !examenFinalizado)) return;
        comprobarCliente();
        btnComenzar.disabled = true;
        btnComenzar.textContent = "Preparando examen…";
        try {
            const { data: authData, error: authError } = await cliente.auth.getUser();
            if (authError) throw authError;
            if (!authData?.user) {
                throw new Error("Debes iniciar sesión para comenzar un examen.");
            }

            const cantidad = Number(selectorCantidad.value);
            if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 200) {
                throw new Error("Selecciona una cantidad válida de preguntas.");
            }

            const { data, error } = await cliente.rpc("start_exam", {
                p_total_questions: cantidad
            });
            if (error) throw error;
            if (!data || !data.attempt_id || !Array.isArray(data.questions)) {
                throw new Error("La función de inicio devolvió una respuesta incompleta.");
            }

            intentoId = data.attempt_id;
            preguntas = data.questions.map(normalizarPregunta);
            if (!preguntas.length) throw new Error("El examen no contiene preguntas.");
            duracionSegundos = Number(data.duration_seconds) || calcularDuracionLocal(preguntas.length);
            preguntaActual = 0;
            respuestasUsuario = Array(preguntas.length).fill(null);
            guardadosPendientes = new Map();
            erroresGuardado.clear();
            examenFinalizado = false;
            finalizando = false;
            finLocalMs = Date.now() + duracionSegundos * 1000;

            const criterio = document.querySelector(".criterio strong");
            if (criterio) criterio.textContent = `${calcularMinimoApto(preguntas.length)} aciertos de ${preguntas.length}`;
            const nombre = authData.user.user_metadata?.full_name || authData.user.user_metadata?.name;
            if (nombre && $("nombre-alumno")) $("nombre-alumno").textContent = nombre;

            pantallaConfiguracion.classList.add("oculto");
            pantallaResultado.classList.add("oculto");
            pantallaExamen.classList.remove("oculto");
            actualizarCronometro();
            mostrarPregunta();
            iniciarCronometro();
            window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (error) {
            console.error("Error iniciando examen:", error);
            mostrarError(error.message);
        } finally {
            btnComenzar.disabled = false;
            btnComenzar.textContent = "Comenzar examen →";
        }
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

    async function seleccionarRespuesta(indice) {
        if (examenFinalizado || finalizando || !intentoId) return;
        if (!Number.isInteger(indice) || indice < 0 || indice > 3) return;
        const indicePregunta = preguntaActual;
        const pregunta = preguntas[indicePregunta];
        respuestasUsuario[indicePregunta] = indice;
        mostrarPregunta();

        // Serializa el guardado por pregunta y conserva el último cambio del alumno.
        const clave = pregunta.codigo;
        const guardado = (async () => {
            const previo = guardadosPendientes.get(clave);
            if (previo) await previo.catch(() => {});
            const { error } = await cliente.rpc("save_exam_answer", {
                p_attempt_id: intentoId,
                p_question_id: clave,
                p_selected_option: indice
            });
            if (error) throw error;
            erroresGuardado.delete(clave);
        })();
        guardadosPendientes.set(clave, guardado);
        try {
            await guardado;
        } catch (error) {
            erroresGuardado.set(clave, { indice: indicePregunta, opcion: indice, error });
            console.error("Error guardando respuesta:", error);
            if (!finalizando) {
                mostrarError(error.message || "No se ha podido guardar tu respuesta. Comprueba la conexión y vuelve a seleccionarla.");
            }
        } finally {
            if (guardadosPendientes.get(clave) === guardado) guardadosPendientes.delete(clave);
        }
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
                if (examenFinalizado || finalizando) return;
                preguntaActual = indice;
                mostrarPregunta();
                window.scrollTo({ top: 0, behavior: "smooth" });
            });
            navegadorPreguntas.appendChild(boton);
        });
    }

    function actualizarCronometro() {
        const restantes = Math.max(0, Math.ceil((finLocalMs - Date.now()) / 1000));
        cronometro.textContent = formatearTiempo(restantes);
        barraTiempo.style.width = `${(restantes / duracionSegundos) * 100}%`;
        cronometroCard.classList.toggle("urgente", restantes <= 60);
        return restantes;
    }

    function iniciarCronometro() {
        clearInterval(temporizador);
        temporizador = setInterval(() => {
            if (actualizarCronometro() <= 0) {
                clearInterval(temporizador);
                finalizarExamen(true);
            }
        }, 500);
    }

    function añadirLineaRevision(contenedor, clase, texto) {
        const linea = document.createElement("div");
        linea.className = `revision-respuesta ${clase}`;
        linea.textContent = texto;
        contenedor.appendChild(linea);
    }

    async function cargarRevision() {
        const { data, error } = await cliente.rpc("get_exam_review", {
            p_attempt_id: intentoId
        });
        if (error) throw error;
        if (!data || !Array.isArray(data.questions)) {
            throw new Error("No se ha podido recuperar la revisión del examen.");
        }
        return data.questions;
    }

    function pintarRevision(items) {
        const revision = $("revision");
        revision.replaceChildren();
        items.forEach((item, indice) => {
            const enunciado = item.question ?? item.pregunta ?? "";
            const opciones = item.options ?? item.respuestas ?? [];
            const seleccionada = item.selected_option;
            const correcta = item.correct_option;
            const esCorrecta = item.is_correct === true;
            const article = document.createElement("article");
            article.className = "revision-item";

            const titulo = document.createElement("div");
            titulo.className = "revision-pregunta";
            titulo.textContent = `${indice + 1}. ${enunciado}`;
            article.appendChild(titulo);

            const tuRespuesta = seleccionada === null || seleccionada === undefined
                ? "Sin responder"
                : `${String.fromCharCode(65 + seleccionada)}. ${opciones[seleccionada] ?? ""}`;
            añadirLineaRevision(article, esCorrecta ? "correcta" : "incorrecta",
                `${esCorrecta ? "✓" : "✗"} Tu respuesta: ${tuRespuesta}`);

            if (!esCorrecta && Number.isInteger(correcta)) {
                añadirLineaRevision(article, "correcta",
                    `✓ Respuesta correcta: ${String.fromCharCode(65 + correcta)}. ${opciones[correcta] ?? ""}`);
            }

            if (item.explanation) {
                const explicacion = document.createElement("div");
                explicacion.className = "revision-explicacion";
                explicacion.textContent = item.explanation;
                article.appendChild(explicacion);
            }
            if (item.norma) {
                const norma = document.createElement("small");
                norma.className = "revision-codigo";
                norma.textContent = `Referencia normativa: ${item.norma}`;
                article.appendChild(norma);
            }
            if (item.doctrinal_reference) {
                const doctrinal = document.createElement("small");
                doctrinal.className = "revision-codigo";
                doctrinal.textContent = `Referencia doctrinal: ${item.doctrinal_reference}`;
                article.appendChild(doctrinal);
            }
            if (item.question_id) {
                const codigo = document.createElement("small");
                codigo.className = "revision-codigo";
                codigo.textContent = `Código: ${item.question_id}`;
                article.appendChild(codigo);
            }
            revision.appendChild(article);
        });
    }

    async function finalizarExamen(automatico = false) {
        if (examenFinalizado || finalizando || !intentoId) return;
        const sinResponder = respuestasUsuario.filter(x => x === null).length;
        if (!automatico && sinResponder > 0) {
            const confirmar = window.confirm(`Todavía tienes ${sinResponder} pregunta(s) sin responder. ¿Quieres finalizar el test?`);
            if (!confirmar) return;
        }

        finalizando = true;
        clearInterval(temporizador);
        btnFinalizar.disabled = true;
        btnSiguiente.disabled = true;
        btnAnterior.disabled = true;
        try {
            // Espera los guardados en curso antes de pedir la corrección del servidor.
            await Promise.allSettled(Array.from(guardadosPendientes.values()));

            // En una finalización manual no cerramos el intento si alguna respuesta
            // marcada por el alumno no llegó a guardarse. El alumno puede volver a
            // seleccionar esa opción y reintentar mientras siga dentro del tiempo.
            if (!automatico && erroresGuardado.size > 0) {
                const cantidadErrores = erroresGuardado.size;
                finalizando = false;
                btnFinalizar.disabled = false;
                btnSiguiente.disabled = false;
                btnAnterior.disabled = false;
                iniciarCronometro();
                mostrarError(`Hay ${cantidadErrores} respuesta(s) que todavía no se han podido guardar. Vuelve a seleccionar esas respuestas cuando tengas conexión y después finaliza el examen.`);
                return;
            }

            const { data, error } = await cliente.rpc("submit_exam", {
                p_attempt_id: intentoId
            });
            if (error) throw error;
            if (!data || typeof data.correct_answers !== "number" || typeof data.total_questions !== "number") {
                throw new Error("La corrección del servidor devolvió un resultado incompleto.");
            }

            examenFinalizado = true;
            const aciertos = data.correct_answers;
            const total = data.total_questions;
            const porcentaje = data.percentage;
            const apto = data.passed === true;
            const tiempoEmpleado = data.elapsed_seconds ?? 0;
            $("resultado-icono").textContent = apto ? "✓" : "×";
            $("resultado-titulo").textContent = apto ? "APTO" : "NO APTO";
            $("resultado-subtitulo").textContent = automatico || data.timed_out
                ? "El tiempo se ha agotado y el test se ha corregido automáticamente."
                : apto ? "Has superado el test de práctica." : "No has alcanzado el mínimo de aciertos en esta práctica.";
            $("resultado-aciertos").textContent = `${aciertos} / ${total}`;
            $("resultado-porcentaje").textContent = `${porcentaje} %`;
            $("resultado-tiempo").textContent = formatearTiempo(tiempoEmpleado);
            const criterio = document.querySelector(".criterio strong");
            if (criterio) criterio.textContent = `${calcularMinimoApto(total)} aciertos de ${total}`;
            document.querySelector(".resultado-card").classList.toggle("no-apto", !apto);

            pantallaExamen.classList.add("oculto");
            pantallaResultado.classList.remove("oculto");
            $("revision").textContent = "Cargando revisión…";
            window.scrollTo({ top: 0, behavior: "smooth" });

            try {
                const revision = await cargarRevision();
                pintarRevision(revision);
            } catch (reviewError) {
                console.error("Error recuperando revisión:", reviewError);
                $("revision").textContent = "El resultado se ha guardado correctamente, pero no se ha podido cargar la revisión. Puedes consultar tu historial y volver a intentarlo más tarde.";
            }
        } catch (error) {
            console.error("Error finalizando examen:", error);
            // Si el servidor ya cerró el intento, el reintento devolverá el error de intento cerrado.
            mostrarError(error.message || "No se ha podido finalizar el examen. No cierres esta página; vuelve a intentarlo.");
            if (!examenFinalizado) {
                finalizando = false;
                btnFinalizar.disabled = false;
                btnSiguiente.disabled = false;
                btnAnterior.disabled = false;
                iniciarCronometro();
            }
        }
    }

    function volverAConfiguracion() {
        if (!examenFinalizado) return;
        clearInterval(temporizador);
        intentoId = null;
        preguntas = [];
        respuestasUsuario = [];
        examenFinalizado = false;
        finalizando = false;
        pantallaResultado.classList.add("oculto");
        pantallaExamen.classList.add("oculto");
        pantallaConfiguracion.classList.remove("oculto");
        btnFinalizar.disabled = false;
        btnSiguiente.disabled = false;
        btnAnterior.disabled = false;
        actualizarResumenConfiguracion();
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    btnAnterior.addEventListener("click", () => {
        if (!examenFinalizado && !finalizando && preguntaActual > 0) {
            preguntaActual--;
            mostrarPregunta();
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    });
    btnSiguiente.addEventListener("click", () => {
        if (examenFinalizado || finalizando) return;
        if (preguntaActual < preguntas.length - 1) {
            preguntaActual++;
            mostrarPregunta();
            window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
            finalizarExamen(false);
        }
    });
    btnFinalizar.addEventListener("click", () => finalizarExamen(false));
    btnRepetir.addEventListener("click", () => iniciarExamen());
    btnCambiarTest.addEventListener("click", volverAConfiguracion);
    selectorCantidad.addEventListener("change", actualizarResumenConfiguracion);
    btnComenzar.addEventListener("click", iniciarExamen);

    // Estado inicial: conserva la pantalla de configuración y el diseño existente.
    pantallaExamen.classList.add("oculto");
    pantallaResultado.classList.add("oculto");
    actualizarResumenConfiguracion();
})();
