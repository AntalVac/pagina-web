
        document.querySelectorAll('.tooltip-articulo').forEach(ref => {
         ref.addEventListener('mouseenter', () => {
        const tooltip = ref.querySelector('.tooltip-contenido');
        if (!tooltip) return;

        ref.classList.remove('tooltip-arriba');

        const espacioAbajo = window.innerHeight -
            ref.getBoundingClientRect().bottom;

        const alturaTooltip = tooltip.offsetHeight || 250;

        if (espacioAbajo < alturaTooltip + 30) {
            ref.classList.add('tooltip-arriba');
        }
        });

        ref.addEventListener('mouseleave', () => {
        ref.classList.remove('tooltip-arriba');
        });
        });
        document.querySelectorAll('.tooltip-articulo').forEach(ref => {
    ref.addEventListener('mouseenter', () => {
        const tooltip = ref.querySelector('.tooltip-contenido');
        if (!tooltip) return;

        ref.classList.remove('tooltip-arriba');

        const espacioAbajo = window.innerHeight -
            ref.getBoundingClientRect().bottom;

        const alturaTooltip = tooltip.offsetHeight || 250;

        if (espacioAbajo < alturaTooltip + 30) {
            ref.classList.add('tooltip-arriba');
        }
    });

    ref.addEventListener('mouseleave', () => {
        ref.classList.remove('tooltip-arriba');
    });
});