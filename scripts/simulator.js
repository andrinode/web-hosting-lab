(() => {
    const table = window.PoolTable;
    const canvas = document.querySelector("#sim-table");
    const context = canvas.getContext("2d");
    const layout = document.querySelector("#sim-layout");
    const aim = document.querySelector("#sim-aim");
    const power = document.querySelector("#sim-power");
    const hint = document.querySelector("#sim-hint");
    const shoot = document.querySelector("#sim-shoot");
    const next = document.querySelector("#sim-next");
    const result = document.querySelector("#sim-result");
    const score = document.querySelector("#sim-score");
    const aimValue = document.querySelector("#sim-aim-value");
    const powerValue = document.querySelector("#sim-power-value");

    const targetPocket = table.pocket;
    const pockets = [
        { x: 41, y: 41 }, { x: 300, y: 32 }, targetPocket,
        { x: 41, y: 279 }, { x: 300, y: 288 }, { x: 559, y: 279 }
    ];
    const origin = { x: 0, y: 0 };
    const step = 1 / 240;
    const cushion = .81;
    const ballDiameter = table.radius * 2;
    const stopSpeed = 8;
    const drag = Math.exp(-1.13 * step);
    const scores = new Map();

    let cue;
    let object;
    let baseline;
    let phase;

    // Cache the felt and rails so each frame only has to draw the balls and guides.
    const backdrop = document.createElement("canvas");
    backdrop.width = canvas.width;
    backdrop.height = canvas.height;
    table.surface(backdrop.getContext("2d"));

    function ballAt(point) {
        return { ...point, vx: 0, vy: 0, pocket: null };
    }

    function shotAngle() {
        return baseline + Number(aim.value) * Math.PI / 180;
    }

    function drawGuide(to) {
        context.save();
        context.setLineDash([6, 6]);
        context.strokeStyle = "#f3f6e8";
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(cue.x, cue.y);
        context.lineTo(to.x, to.y);
        context.stroke();
        context.restore();
    }

    function render() {
        context.drawImage(backdrop, 0, 0);
        if (phase === "ready") {
            if (hint.checked) {
                table.paths(context, cue);
                table.target(context, table.ghost);
            }
            const angle = shotAngle();
            const axis = table.offset(origin, angle, 1);
            const xLimit = axis.x > 0 ? 543 - cue.x : 57 - cue.x;
            const yLimit = axis.y > 0 ? 263 - cue.y : 57 - cue.y;
            const length = Math.min(185, Math.abs(xLimit / axis.x), Math.abs(yLimit / axis.y));
            drawGuide(table.offset(cue, angle, length));
        }
        if (!object.pocket) table.ball(context, object, true);
        if (!cue.pocket) table.ball(context, cue);
    }

    function setPhase(value) {
        phase = value;
        const rolling = phase === "rolling";
        const ready = phase === "ready";
        canvas.setAttribute("aria-busy", String(rolling));
        layout.disabled = rolling;
        aim.disabled = power.disabled = hint.disabled = shoot.disabled = !ready;
        next.disabled = phase !== "finished";
    }

    function refreshAim() {
        const offset = Number(aim.value);
        aimValue.value = (offset > 0 ? "+" : "") + offset.toFixed(1) + "°";
        aim.setAttribute("aria-valuetext", offset === 0
            ? "0 degrees, center of the object ball"
            : Math.abs(offset).toFixed(1) + " degrees " + (offset > 0 ? "clockwise" : "counterclockwise"));
        render();
    }

    function currentScore() {
        const mode = layout.value;
        if (!scores.has(mode)) {
            let previous;
            try {
                previous = JSON.parse(localStorage.getItem("straight-line-pool/simulator/" + mode));
            } catch {
                // Storage can be unavailable when the site is opened as a local file.
            }
            const valid = previous && Number.isSafeInteger(previous.made) && Number.isSafeInteger(previous.shots)
                && previous.made >= 0 && previous.shots >= previous.made;
            scores.set(mode, valid ? previous : { made: 0, shots: 0 });
        }
        return scores.get(mode);
    }

    function showScore() {
        const { made, shots } = currentScore();
        score.textContent = made + " / " + shots;
    }

    function prepare(preserveAim = false) {
        cue = ballAt(table.setup(Number(layout.value)));
        object = ballAt(table.object);
        baseline = Math.atan2(object.y - cue.y, object.x - cue.x);
        if (!preserveAim) aim.value = "0";
        setPhase("ready");
        result.textContent = "Ready to shoot.";
        showScore();
        refreshAim();
    }

    function move(ball) {
        if (ball.pocket) return;
        ball.x += ball.vx * step;
        ball.y += ball.vy * step;
        ball.vx *= drag;
        ball.vy *= drag;

        ball.pocket = pockets.find(pocket => Math.hypot(ball.x - pocket.x, ball.y - pocket.y) < 23) ?? null;
        if (ball.pocket) {
            ball.vx = ball.vy = 0;
            return;
        }

        // Openings near the corners and side pockets interrupt the cushions.
        const sideCushion = ball.y > 73 && ball.y < 247;
        const longCushion = ball.x > 82 && ball.x < 518 && Math.abs(ball.x - 300) > 19;
        const left = sideCushion ? 42 + table.radius : 27;
        const right = sideCushion ? 558 - table.radius : 573;
        const top = longCushion ? 42 + table.radius : 26;
        const bottom = longCushion ? 278 - table.radius : 294;
        if (ball.x < left || ball.x > right) {
            ball.x = Math.max(left, Math.min(right, ball.x));
            ball.vx = (ball.x === left ? 1 : -1) * Math.abs(ball.vx) * cushion;
        }
        if (ball.y < top || ball.y > bottom) {
            ball.y = Math.max(top, Math.min(bottom, ball.y));
            ball.vy = (ball.y === top ? 1 : -1) * Math.abs(ball.vy) * cushion;
        }
        if (Math.hypot(ball.vx, ball.vy) < stopSpeed) ball.vx = ball.vy = 0;
    }

    function collide(previousCue, previousObject) {
        if (cue.pocket || object.pocket) return;
        const dx = object.x - cue.x;
        const dy = object.y - cue.y;
        const distance = Math.hypot(dx, dy);
        if (distance >= ballDiameter || distance < .001) return;

        const startX = previousObject.x - previousCue.x;
        const startY = previousObject.y - previousCue.y;
        const travelX = dx - startX;
        const travelY = dy - startY;
        const travelSquared = travelX ** 2 + travelY ** 2;
        const dot = startX * travelX + startY * travelY;
        const outside = startX ** 2 + startY ** 2 - ballDiameter ** 2;
        const discriminant = dot ** 2 - travelSquared * outside;

        // Find first contact within this time step so thin cuts use the right collision angle.
        const fraction = Math.max(0, Math.min(1, travelSquared && discriminant >= 0
            ? (-dot - Math.sqrt(discriminant)) / travelSquared
            : 1));
        const hitX = startX + fraction * travelX;
        const hitY = startY + fraction * travelY;
        const hitDistance = Math.hypot(hitX, hitY);
        if (hitDistance < .001) return;
        const nx = hitX / hitDistance;
        const ny = hitY / hitDistance;
        const approach = (cue.vx - object.vx) * nx + (cue.vy - object.vy) * ny;
        if (approach <= 0) {
            const correction = (ballDiameter - distance) / 2;
            cue.x -= dx / distance * correction;
            cue.y -= dy / distance * correction;
            object.x += dx / distance * correction;
            object.y += dy / distance * correction;
            return;
        }

        const impulse = approach * .98;
        cue.vx -= impulse * nx;
        cue.vy -= impulse * ny;
        object.vx += impulse * nx;
        object.vy += impulse * ny;
        const remaining = (1 - fraction) * step;
        cue.x = previousCue.x + (cue.x - previousCue.x) * fraction + cue.vx * remaining;
        cue.y = previousCue.y + (cue.y - previousCue.y) * fraction + cue.vy * remaining;
        object.x = previousObject.x + (object.x - previousObject.x) * fraction + object.vx * remaining;
        object.y = previousObject.y + (object.y - previousObject.y) * fraction + object.vy * remaining;
    }

    function finish() {
        const made = object.pocket === targetPocket && !cue.pocket;
        const attempt = currentScore();
        attempt.shots += 1;
        if (made) attempt.made += 1;
        try {
            localStorage.setItem("straight-line-pool/simulator/" + layout.value, JSON.stringify(attempt));
        } catch {
            // Keep the result in memory when storage is unavailable.
        }
        showScore();
        setPhase("finished");
        if (cue.pocket) {
            result.textContent = "Scratch. The cue ball went into a pocket.";
        } else if (made) {
            result.textContent = "Made it! The yellow ball fell into the marked corner.";
        } else if (object.pocket) {
            result.textContent = "Missed. The yellow ball went into a different pocket.";
        } else {
            result.textContent = "Missed. Try adjusting the aim or power.";
        }
        next.focus({ preventScroll: true });
    }

    function play() {
        if (phase !== "ready") return;
        const angle = shotAngle();
        const speed = 80 + Number(power.value) * 10;
        cue.vx = Math.cos(angle) * speed;
        cue.vy = Math.sin(angle) * speed;
        result.textContent = "Shot in motion.";
        setPhase("rolling");

        let previous = performance.now();
        let pending = 0;
        function frame(time) {
            pending += Math.max(0, Math.min((time - previous) / 1000, .05));
            previous = time;
            while (pending >= step) {
                const previousCue = { x: cue.x, y: cue.y };
                const previousObject = { x: object.x, y: object.y };
                move(cue);
                move(object);
                collide(previousCue, previousObject);
                pending -= step;
            }

            render();
            if (cue.vx || cue.vy || object.vx || object.vy) {
                requestAnimationFrame(frame);
            } else {
                finish();
            }
        }
        requestAnimationFrame(frame);
    }

    canvas.addEventListener("pointerdown", (event) => {
        if (phase !== "ready") return;
        const bounds = canvas.getBoundingClientRect();
        const x = (event.clientX - bounds.left) * canvas.width / bounds.width;
        const y = (event.clientY - bounds.top) * canvas.height / bounds.height;
        if (Math.hypot(x - cue.x, y - cue.y) < table.radius) return;
        const direction = Math.atan2(y - cue.y, x - cue.x) - baseline;
        const offset = Math.atan2(Math.sin(direction), Math.cos(direction)) * 180 / Math.PI;
        aim.value = String(Math.max(Number(aim.min), Math.min(Number(aim.max), offset)));
        refreshAim();
    });

    aim.addEventListener("input", refreshAim);
    power.addEventListener("input", () => { powerValue.value = power.value + "%"; });
    hint.addEventListener("change", render);
    layout.addEventListener("change", () => prepare());
    shoot.addEventListener("click", play);
    next.addEventListener("click", () => {
        prepare(true);
        shoot.focus({ preventScroll: true });
    });

    prepare();
})();
