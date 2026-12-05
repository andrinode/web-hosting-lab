(() => {
    const table = window.PoolTable;
    const layouts = { straight: [0], cut: [30], ladder: [14, 35, 57] };

    document.querySelectorAll("canvas[data-layout]").forEach((canvas) => {
        const ctx = canvas.getContext("2d");
        const angles = layouts[canvas.dataset.layout];
        table.surface(ctx);
        table.paths(ctx, table.setup(angles[0]));
        table.ball(ctx, table.object, true);
        angles.forEach((angle, index) => {
            const point = table.setup(angle);
            table.ball(ctx, point);
            if (angles.length > 1) table.label(ctx, index + 1, point, 16, "#264639");
        });
    });

    document.querySelectorAll("[data-drill]").forEach((drill) => {
        const key = "straight-line-pool/" + drill.dataset.drill;
        const display = drill.querySelector("[data-score]");
        const reset = drill.querySelector('[data-action="reset"]');
        let made = 0;
        let shots = 0;

        try {
            const saved = JSON.parse(localStorage.getItem(key));
            if (saved && Number.isSafeInteger(saved.made) && Number.isSafeInteger(saved.shots)
                && saved.made >= 0 && saved.shots >= saved.made) {
                ({ made, shots } = saved);
            }
        } catch {
            // The score remains usable in memory if this browser disables storage.
        }

        function showScore() {
            display.textContent = made + " / " + shots;
            reset.disabled = shots === 0;
        }

        drill.querySelectorAll("button[data-action]").forEach((button) => {
            button.addEventListener("click", () => {
                if (button.dataset.action === "reset") {
                    made = 0;
                    shots = 0;
                    drill.querySelector('[data-action="made"]').focus();
                } else {
                    shots += 1;
                    if (button.dataset.action === "made") made += 1;
                }

                showScore();
                try {
                    localStorage.setItem(key, JSON.stringify({ made, shots }));
                } catch {
                    // Local storage is optional.
                }
            });
        });

        showScore();
    });
})();
