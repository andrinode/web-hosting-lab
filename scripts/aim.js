(() => {
    const table = window.PoolTable;
    const canvas = document.querySelector("#aim-table");
    const context = canvas.getContext("2d");
    const slider = document.querySelector("#cut-angle");
    const value = document.querySelector("#angle-value");
    const button = document.querySelector("#replay");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let resetTimer = 0;

    function render(progress = 0) {
        const degrees = Number(slider.value);
        const cue = table.setup(degrees);
        const approach = table.heading - degrees * Math.PI / 180;
        table.surface(context);

        if (progress === 0) {
            table.paths(context, cue);
            table.target(context, table.ghost);
            table.ball(context, table.object, true);
            table.ball(context, cue);
            return;
        }

        const contact = .42;
        const afterContact = Math.max(0, (progress - contact) / (1 - contact));
        const easeOut = 1 - (1 - afterContact) ** 2;
        const movingObject = table.offset(table.object, table.heading, table.distance * easeOut);
        const objectSize = table.radius * Math.max(0, Math.min(1, (1 - easeOut) * 11));
        const movingCue = progress < contact
            ? table.offset(cue, approach, table.cueDistance * progress / contact)
            : table.offset(table.ghost, table.heading - Math.PI / 2, 71 * Math.sin(degrees * Math.PI / 180) * easeOut);
        table.ball(context, movingObject, true, objectSize);
        table.ball(context, movingCue);
    }

    function stopPlayback() {
        cancelAnimationFrame(frame);
        clearTimeout(resetTimer);
    }

    slider.addEventListener("input", () => {
        stopPlayback();
        value.value = slider.value + "°";
        slider.setAttribute("aria-valuetext", slider.value + " degrees");
        render();
    });

    button.addEventListener("click", () => {
        stopPlayback();
        if (motion.matches) {
            render(1);
            resetTimer = setTimeout(() => render(), 1200);
            return;
        }

        const start = performance.now();
        function animate(now) {
            const progress = Math.min(1, (now - start) / 1120);
            render(progress);
            if (progress < 1) {
                frame = requestAnimationFrame(animate);
            } else {
                resetTimer = setTimeout(() => render(), 850);
            }
        }
        frame = requestAnimationFrame(animate);
    });

    render();
})();
