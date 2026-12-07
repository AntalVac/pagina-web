/* Navegación por pantallas para el tema 1. Solo se activa en Derecho Privado. */
(function () {
    "use strict";

    window.iniciarPaginacionTema = function () {
        const tema = document.querySelector("#contenido .tema");
        if (!tema || tema.dataset.paginado === "si") return;

        const cabecera = tema.querySelector(":scope > .tema-header");
        const limites = Array.from(tema.querySelectorAll("h2, h4")).filter(function (h) {
            return /^\s*\d+\s*\./.test(h.textContent) || /conclusión/i.test(h.textContent);
        });
        if (!limites.length) return;

        const fragmentos = [];
        for (let i = 0; i < limites.length; i++) {
            const rango = document.createRange();
            rango.setStartBefore(limites[i]);
            if (i + 1 < limites.length) {
                rango.setEndBefore(limites[i + 1]);
            } else {
                rango.setEnd(tema, tema.childNodes.length);
            }
            fragmentos.push({ titulo: limites[i].textContent.trim(), contenido: rango.cloneContents() });
        }

        // Guardar la cabecera original y reemplazar el cuerpo por las pantallas clonadas.
        tema.innerHTML = "";
        if (cabecera) tema.appendChild(cabecera);
        tema.classList.add("tema-con-pantallas");
        const contenedor = document.getElementById("contenido");
        if (contenedor) contenedor.classList.add("modo-pantallas");
        tema.dataset.paginado = "si";

        const pantallas = [];
        fragmentos.forEach(function (fragmento, indice) {
            const pantalla = document.createElement("section");
            pantalla.className = "pantalla-paginada";
            pantalla.dataset.indice = String(indice);
            pantalla.setAttribute("aria-label", fragmento.titulo || ("Pantalla " + (indice + 1)));
            pantalla.hidden = indice !== 0;
            pantalla.appendChild(fragmento.contenido);
            tema.appendChild(pantalla);
            pantallas.push(pantalla);
        });

        const navegacion = document.createElement("nav");
        navegacion.className = "navegacion-pantallas";
        navegacion.setAttribute("aria-label", "Navegación del tema");
        navegacion.innerHTML = '<button type="button" class="pantalla-anterior">← Anterior</button>' +
            '<span class="contador-pantallas" aria-live="polite"></span>' +
            '<button type="button" class="pantalla-siguiente">Siguiente →</button>';
        tema.appendChild(navegacion);

        const anterior = navegacion.querySelector(".pantalla-anterior");
        const siguiente = navegacion.querySelector(".pantalla-siguiente");
        const contador = navegacion.querySelector(".contador-pantallas");
        let actual = 0;

        function mostrar(indice) {
            actual = Math.max(0, Math.min(indice, pantallas.length - 1));
            pantallas.forEach(function (pantalla, i) {
                pantalla.hidden = i !== actual;
                if (i === actual) pantalla.scrollTop = 0;
            });
            anterior.disabled = actual === 0;
            siguiente.disabled = actual === pantallas.length - 1;
            contador.textContent = "Pantalla " + (actual + 1) + " de " + pantallas.length;
            navegacion.classList.toggle("es-final", actual === pantallas.length - 1);
        }

        anterior.addEventListener("click", function () { mostrar(actual - 1); });
        siguiente.addEventListener("click", function () { mostrar(actual + 1); });
        document.addEventListener("keydown", function (evento) {
            if (!tema.isConnected || evento.altKey || evento.ctrlKey || evento.metaKey) return;
            const etiqueta = evento.target && evento.target.tagName;
            if (["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(etiqueta)) return;
            if (evento.key === "ArrowLeft") mostrar(actual - 1);
            if (evento.key === "ArrowRight") mostrar(actual + 1);
        });

        // Ajuste de tooltips para el contenido que se inyecta dinámicamente.
        tema.querySelectorAll(".tooltip-articulo").forEach(function (ref) {
            ref.addEventListener("mouseenter", function () {
                const tooltip = ref.querySelector(".tooltip-contenido");
                if (!tooltip) return;
                ref.classList.remove("tooltip-arriba");
                const espacioAbajo = window.innerHeight - ref.getBoundingClientRect().bottom;
                if (espacioAbajo < (tooltip.offsetHeight || 250) + 30) ref.classList.add("tooltip-arriba");
            });
            ref.addEventListener("mouseleave", function () { ref.classList.remove("tooltip-arriba"); });
        });
        mostrar(0);
    };
})();
