
/* =========================================================
   ELEMENTOS PRINCIPALES
   ========================================================= */

const contenido = document.getElementById("contenido");
const botones = document.querySelectorAll("[data-vista]");

// Estado necesario para regresar desde GLOBAL_preguntas.html al punto exacto
// del manual desde el que se abrió una pregunta.
const CLAVE_RETORNO_PREGUNTAS = "antalvacGlobalPreguntasReturn";
let vistaActual = null;

// Guarda la vista y las posiciones de lectura al abrir la pantalla provisional.
let origenPantallaProvisional = null;


/* =========================================================
   VISTAS
   ========================================================= */

const vistas = {

/*================1.- ELEMENTOS DE DERECHO PRIVADO===========*/
    "DerechoPrivado": "html_tte/11DechoPrivado.html",
    "ContratoMercantil": "html_tte/12ContraMercantil.html",
    "condic_general": "html_tte/13Condic_Generales.html",
    "junta": "html_tte/14JuntaArbitral.html",
    "cmr": "html_tte/15cmr.html",

/*====2. EL TRANSPORTISTA COMO EMPRESARIO MERCANTIL.==========*/
    "empremercantil": "html_tte/21empremercantil.html",
    "obligaformal": "html_tte/22obligaformales.html",
    "empreindivi": "html_tte/23empreindivi.html",
    "seciemerc": "html_tte/24seciemerc.html",
    "socianonima": "html_tte/25socianonima.html",
    "socierespcivil":"html_tte/26socierespcivil.html",
    "sociecoop": "html_tte/27sociecoop.html",
    "suspagos": "html_tte/28suspagos.html",

/*===========3.- DERECHO SOCIAL===============================*/
    "delegado": "html_tte/31delegados.html",
    "obligaciones":"html_tte/32obligaciones.html",
    "contratos":"html_tte/33contratos.html",
    "tacografo":"html_tte/34tacógrafo.html",

/*===========4.- DERECHO FISCAL===============================*/
    "eliva": "html_tte/41eliva.html",
    "elirpf":"html_tte/42elirpf.html",
    "impuestosocie":"html_tte/43impuestosocie.html",
    "otrostributos":"html_tte/44otrostributos.html",

/*===========5.- GESTION COMERCIAL============================*/
    "letracambio":"html_tte/51letracambio.html",
    "creditobanc":"html_tte/52creditobanc.html",
    "contrafianza":"html_tte/53contrafianza.html",
    "leasing":"html_tte/54leasing.html",
    "elbalance":"html_tte/55elbalance.html",
    "ctaperganacias":"html_tte/56ctaperganacias.html",
    "ratiofinanc":"html_tte/57ratiofinanc.html",
    "presupuesto":"html_tte/58presupuesto.html",
    "costes":"html_tte/59costes.html",
    "departamentacion":"html_tte/510departamentacion.html",
    "planificacion":"html_tte/511planificacion.html",
    "marketing":"html_tte/512marketing.html",
    "contratoseguro":"html_tte/513contratoseguro.html",
    "segurrespcivil":"html_tte/514segurrespcivil.html",
    "segurtte":"html_tte/515segurtte.html",
    "informatizacion":"html_tte/516informatizacion.html",
    "facturacion":"html_tte/517facturacion.html",
    "agenciatte":"html_tte/518agenciatte.html",

/*===========6.- ACCESO AL MERCADO============================*/
    "profesiontta":"html_tte/61profesiontta.html",
    "ttainterior":"html_tte/62ttainterior.html",
    "ttainternacional":"html_tte/63ttainternacional.html",
    "documentos":"html_tte/64documentos.html",
    "logistica":"html_tte/65logistica.html",
    "fronteras":"html_tte/66fronteras.html",
    "controltte":"html_tte/67controltte.html",

/*===========7.- NORMAS DE EXPLOTACIÓN=======================*/
    "pesodimension":"html_tte/71pesosdimension.html",
    "vehiculosligpesados":"html_tte/72vehiculosligpesados.html",
    "tramiadministrativo":"html_tte/73tramiadministrativo.html",
    "limitacionesgases":"html_tte/74limitacionesgases.html",
    "planesperiodicos":"html_tte/75planesperiodicos.html",
    "proteccmercancia":"html_tte/76proteccmercancia.html",
    "transpintermodal":"html_tte/77transpintermodal.html",
    "atp":"html_tte/79elatp.html",
    "animalesvivos":"html_tte/710animalesvivos.html",
    "adr":"html_tte/78eladr.html",

/*===========8.- SEGURIDAD EN CARRETERA===================*/
    "permisocon":"html_tte/81permisocon.html",
    "circulavehículos":"html_tte/82circulavehículos.html",
    "segurconduccion":"html_tte/83segurconduccion.html",
/*================IMAGEN EN CONSTRUCCION=====================*/    
    "en_construccion": "html_tte/en_construccion.html",
};


/* =========================================================
   CARGAR VISTAS DEL MENÚ
   ========================================================= */

botones.forEach(function (boton) {
    boton.addEventListener("click", function (event) {
        event.preventDefault();
        const nombreVista = boton.dataset.vista;
        cargarVista(nombreVista);
    });
});


/* =========================================================
   NUMERACIÓN JERÁRQUICA DE CAPÍTULOS
   Lee el número del encabezado "CAPÍTULO N" de cada .apartado.
   ========================================================= */

function actualizarNumeracionCapitulos(contenedor) {
    if (!contenedor || typeof contenedor.querySelectorAll !== "function") return;

    contenedor.querySelectorAll(".apartado").forEach(function (apartado) {
        const encabezado = apartado.querySelector(":scope > .nota h2, :scope > .nota h3");
        if (!encabezado) return;

        const coincidencia = encabezado.textContent
            .replace(/\s+/g, " ")
            .trim()
            .match(/\bCAP[IÍ]TULO\s+0*(\d+)\b/i);

        if (!coincidencia) return;

        const numeroCapitulo = String(Number(coincidencia[1]));
        apartado.style.setProperty("--numero-capitulo", '"' + numeroCapitulo + '"');
        apartado.classList.add("apartado-con-capitulo");
    });
}


/* =========================================================
   PANTALLA PROVISIONAL: GUARDAR Y RECUPERAR EL TEMA ANTERIOR
   ========================================================= */

function capturarScrollDeVistaActual() {
    const posiciones = [];
    const elementos = [contenido, ...contenido.querySelectorAll("*")];

    elementos.forEach(function (elemento) {
        const estilo = window.getComputedStyle(elemento);
        const tieneDesplazamiento = elemento.scrollHeight > elemento.clientHeight + 1;
        const permiteScroll = /(auto|scroll|overlay)/.test(estilo.overflowY);

        if ((elemento === contenido || tieneDesplazamiento) && permiteScroll) {
            const ruta = elemento === contenido
                ? []
                : rutaDentroDelContenido(contenido, elemento);

            if (ruta) {
                posiciones.push({ ruta: ruta, top: elemento.scrollTop });
            }
        }
    });

    if (!posiciones.some(function (p) { return p.ruta.length === 0; })) {
        posiciones.push({ ruta: [], top: contenido.scrollTop });
    }

    return posiciones;
}


function abrirPantallaProvisional() {
    if (!vistaActual || vistaActual === "en_construccion") return;

    origenPantallaProvisional = {
        vista: vistaActual,
        posicionesScroll: capturarScrollDeVistaActual()
    };
}


window.volverDesdePantallaProvisional = function () {
    if (!origenPantallaProvisional) {
        console.warn("No hay un tema anterior guardado para regresar.");
        return;
    }

    const origen = origenPantallaProvisional;
    origenPantallaProvisional = null;

    cargarVista(origen.vista, {
        posicionesScroll: origen.posicionesScroll,
        esRetornoPantallaProvisional: true
    });
};


// Abre la pantalla provisional desde enlaces incluidos en temas cargados con fetch().
window.abrirPantallaProvisional = function () {
    cargarVista("en_construccion");
};


/* =========================================================
   CARGA DE CONTENIDOS
   ========================================================= */

function cargarVista(nombreVista, opciones = {}) {
    const archivo = vistas[nombreVista];

    if (!archivo) {
        contenido.innerHTML = `
            <div class="error">
                <h2>Error</h2>
                <p>No existe la sección: <strong>${nombreVista}</strong></p>
            </div>
        `;
        return;
    }

    // Detecta la pantalla provisional por el archivo de destino, no por
    // el nombre de la ruta del menú (p. ej. "empremercantil").
    const esPantallaProvisional = archivo === "/html_tte/en_construccion.html";

    if (
        esPantallaProvisional &&
        !opciones.esRetornoPantallaProvisional &&
        vistaActual &&
        vistaActual !== "en_construccion"
    ) {
        abrirPantallaProvisional();
    }

    contenido.innerHTML = `<div class="loading">Cargando...</div>`;

    fetch(archivo)
        .then(function (respuesta) {
            if (!respuesta.ok) {
                throw new Error("No se pudo cargar el archivo: " + archivo);
            }
            return respuesta.text();
        })
        .then(function (html) {
            contenido.innerHTML = html;

            // Aplica la numeración capítulo.tema.subapartado (3.1.1).
            actualizarNumeracionCapitulos(contenido);

            vistaActual = nombreVista;

            // El tema 1 usa navegación por pantallas.
            if (nombreVista === "DerechoPrivado" && typeof window.iniciarPaginacionTema === "function") {
                window.iniciarPaginacionTema();
            } else {
                contenido.classList.remove("modo-pantallas");
            }

            botones.forEach(function (item) {
                item.classList.remove("activo");
            });

            botonActivo(nombreVista);

            // Recupera las posiciones de desplazamiento guardadas.
            if (Array.isArray(opciones.posicionesScroll)) {
                requestAnimationFrame(function () {
                    requestAnimationFrame(function () {
                        restaurarPosicionesScroll(opciones.posicionesScroll);

                        if (opciones.consumirRetorno) {
                            try {
                                sessionStorage.removeItem(CLAVE_RETORNO_PREGUNTAS);
                            } catch (_) {}
                        }
                    });
                });
            }

            if (window.innerWidth <= 700) {
                const sidebarMovil = document.getElementById("sidebar");
                if (sidebarMovil) {
                    sidebarMovil.classList.add("oculto");
                }
            }
        })
        .catch(function (error) {
            console.error(error);

            contenido.innerHTML = `
                <div class="error">
                    <h2>Error</h2>
                    <p>No se pudo cargar la sección <strong>${nombreVista}</strong>.</p>
                    <small>${error.message}</small>
                </div>
            `;
        });
}


function botonActivo(nombreVista) {
    const boton = document.querySelector(`[data-vista="${nombreVista}"]`);

    if (boton) {
        boton.classList.add("activo");
    }
}


/* =========================================================
   BOTÓN DE LAS TRES LÍNEAS
   ========================================================= */

const btnMenu = document.getElementById("btnMenu");
const sidebar = document.getElementById("sidebar");

if (btnMenu && sidebar) {
    btnMenu.addEventListener("click", function () {
        if (window.innerWidth <= 700) {
            sidebar.classList.toggle("oculto");
        } else {
            sidebar.classList.toggle("colapsado");
        }
    });
}


/* =========================================================
   ACORDEÓN DEL MENÚ LATERAL
   Solo un submenú puede permanecer abierto.
   ========================================================= */

const gruposMenu = document.querySelectorAll(".menu-grupo");

function cerrarTodosLosSubmenus(excepto) {
    gruposMenu.forEach(function (grupo) {
        const submenu = grupo.querySelector(".submenu");
        const boton = grupo.querySelector(".menu-toggle");

        if (!submenu || grupo === excepto) {
            return;
        }

        submenu.classList.remove("abierto");

        if (boton) {
            boton.classList.remove("abierto");
            boton.setAttribute("aria-expanded", "false");
        }
    });
}

gruposMenu.forEach(function (grupo) {
    const boton = grupo.querySelector(".menu-toggle");
    const submenu = grupo.querySelector(".submenu");

    if (!boton || !submenu) {
        return;
    }

    boton.setAttribute("aria-expanded", "false");

    boton.addEventListener("click", function () {
        const estabaAbierto = submenu.classList.contains("abierto");

        cerrarTodosLosSubmenus(grupo);

        if (estabaAbierto) {
            submenu.classList.remove("abierto");
            boton.classList.remove("abierto");
            boton.setAttribute("aria-expanded", "false");
        } else {
            submenu.classList.add("abierto");
            boton.classList.add("abierto");
            boton.setAttribute("aria-expanded", "true");
        }
    });
});


/* =========================================================
   ANIMACIÓN SUAVE DEL ACORDEÓN
   ========================================================= */

const estiloAcordeon = document.createElement("style");

estiloAcordeon.textContent = `
    .submenu {
        display: grid;
        grid-template-rows: 0fr;
        max-height: 0;
        opacity: 0;
        overflow: hidden;
        transition:
            grid-template-rows 0.30s ease,
            max-height 0.30s ease,
            opacity 0.22s ease;
    }

    .submenu > * {
        min-height: 0;
    }

    .submenu.abierto {
        grid-template-rows: 1fr;
        max-height: 500px;
        opacity: 1;
    }

    .submenu-item {
        transition:
            color 0.20s ease,
            background 0.20s ease;
    }

    .menu-flecha {
        transition: transform 0.30s ease;
    }

    .menu-toggle.abierto .menu-flecha {
        transform: rotate(180deg);
    }

    .sidebar.colapsado .submenu {
        display: none;
    }

    @media (prefers-reduced-motion: reduce) {
        .submenu,
        .submenu-item,
        .menu-flecha {
            transition: none;
        }
    }
`;

document.head.appendChild(estiloAcordeon);


/* =========================================================
   VISIÓN DEL TOOLTIP
   ========================================================= */

document.querySelectorAll(".tooltip-articulo").forEach(ref => {

    ref.addEventListener("mouseenter", () => {
        const tooltip = ref.querySelector(".tooltip-contenido");
        if (!tooltip) return;

        ref.classList.remove("tooltip-arriba");

        const espacioAbajo = window.innerHeight -
            ref.getBoundingClientRect().bottom;

        const alturaTooltip = tooltip.offsetHeight || 250;

        if (espacioAbajo < alturaTooltip + 30) {
            ref.classList.add("tooltip-arriba");
        }
    });

    ref.addEventListener("mouseleave", () => {
        ref.classList.remove("tooltip-arriba");
    });

});


/* =========================================================
   REGRESO AL PUNTO EXACTO DESDE EL BANCO DE PREGUNTAS
   ========================================================= */

function rutaDentroDelContenido(contenedor, elemento) {
    const ruta = [];
    let actual = elemento;

    while (actual && actual !== contenedor) {
        const padre = actual.parentElement;
        if (!padre) return null;

        ruta.unshift(Array.prototype.indexOf.call(padre.children, actual));
        actual = padre;
    }

    return actual === contenedor ? ruta : null;
}


function elementoPorRuta(contenedor, ruta) {
    let actual = contenedor;

    for (const indice of ruta || []) {
        if (!actual || !actual.children || !actual.children[indice]) return null;
        actual = actual.children[indice];
    }

    return actual;
}


function capturarPosicionesScroll(enlace) {
    const posiciones = [];
    let actual = enlace;

    while (actual && actual !== contenido) {
        const estilo = window.getComputedStyle(actual);
        const tieneDesplazamiento = actual.scrollHeight > actual.clientHeight + 1;
        const permiteScroll = /(auto|scroll|overlay)/.test(estilo.overflowY);

        if (tieneDesplazamiento && permiteScroll) {
            const ruta = rutaDentroDelContenido(contenido, actual);

            if (ruta) {
                posiciones.push({
                    ruta: ruta,
                    top: actual.scrollTop
                });
            }
        }

        actual = actual.parentElement;
    }

    // El contenedor principal puede ser el que lleva el desplazamiento.
    posiciones.push({
        ruta: [],
        top: contenido.scrollTop
    });

    posiciones.sort((a, b) => a.ruta.length - b.ruta.length);

    return posiciones;
}


function restaurarPosicionesScroll(posiciones) {
    (posiciones || [])
        .slice()
        .sort((a, b) => a.ruta.length - b.ruta.length)
        .forEach(function (posicion) {

            const elemento = elementoPorRuta(contenido, posicion.ruta);

            if (elemento) {
                elemento.scrollTop = posicion.top;
            }

        });
}


function guardarOrigenDePregunta(enlace) {
    if (!vistaActual) return;

    const url = new URL(enlace.href, window.location.href);

    if (!/\/GLOBAL_preguntas\.html$/i.test(url.pathname) || !url.hash) return;

    try {
        sessionStorage.setItem(CLAVE_RETORNO_PREGUNTAS, JSON.stringify({
            vista: vistaActual,
            posicionesScroll: capturarPosicionesScroll(enlace),
            fecha: Date.now()
        }));

    } catch (error) {
        console.warn(
            "No se pudo guardar la posición de origen del manual:",
            error
        );
    }
}


// Captura los enlaces aunque el HTML del manual se haya insertado mediante fetch().
contenido.addEventListener("click", function (event) {

    if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
    ) {
        return;
    }

    const enlace = event.target.closest
        ? event.target.closest("a[href]")
        : null;

    if (!enlace || !contenido.contains(enlace) || enlace.target === "_blank") {
        return;
    }

    guardarOrigenDePregunta(enlace);

});


function leerOrigenDePregunta() {
    try {
        const texto = sessionStorage.getItem(CLAVE_RETORNO_PREGUNTAS);

        if (!texto) return null;

        const datos = JSON.parse(texto);

        // Evita restaurar una navegación antigua.
        if (
            !datos ||
            !datos.vista ||
            !vistas[datos.vista] ||
            !Array.isArray(datos.posicionesScroll)
        ) {
            return null;
        }

        if (datos.fecha && Date.now() - datos.fecha > 30 * 60 * 1000) {
            sessionStorage.removeItem(CLAVE_RETORNO_PREGUNTAS);
            return null;
        }

        return datos;

    } catch (_) {
        return null;
    }
}


function recuperarOrigenDePregunta() {
    const datos = leerOrigenDePregunta();

    if (!datos) return;

    // Si el navegador restauró la página desde su memoria,
    // basta con recuperar el desplazamiento.
    if (vistaActual === datos.vista && !contenido.querySelector(".loading")) {

        requestAnimationFrame(function () {

            restaurarPosicionesScroll(datos.posicionesScroll);

            try {
                sessionStorage.removeItem(CLAVE_RETORNO_PREGUNTAS);
            } catch (_) {}

        });

        return;
    }

    // Si se ha vuelto a cargar principal.html, reconstruye el manual.
    cargarVista(datos.vista, {
        posicionesScroll: datos.posicionesScroll,
        consumirRetorno: true
    });
}


// Se ejecuta tanto en una carga normal como al volver mediante Atrás.
window.addEventListener("pageshow", recuperarOrigenDePregunta);
