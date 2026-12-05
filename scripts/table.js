window.PoolTable = (() => {
    const radius = 16;
    const cueDistance = 118;
    const pocket = { x: 559, y: 41 };
    const object = { x: 393, y: 126 };
    const distance = Math.hypot(pocket.x - object.x, pocket.y - object.y);
    const heading = Math.atan2(pocket.y - object.y, pocket.x - object.x);
    const ghost = offset(object, heading, -2 * radius);

    function offset(point, angle, length) {
        return { x: point.x + Math.cos(angle) * length, y: point.y + Math.sin(angle) * length };
    }

    function setup(angle) {
        return offset(ghost, heading - angle * Math.PI / 180, -cueDistance);
    }

    function circle(ctx, point, size) {
        ctx.beginPath();
        ctx.arc(point.x, point.y, size, 0, Math.PI * 2);
    }

    function segment(ctx, start, end, color, dash = []) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
        ctx.restore();
    }

    function surface(ctx) {
        ctx.clearRect(0, 0, 600, 320);
        const wood = ctx.createLinearGradient(0, 0, 0, 320);
        wood.addColorStop(0, "#715239");
        wood.addColorStop(.48, "#513926");
        wood.addColorStop(1, "#37271d");
        ctx.fillStyle = wood;
        ctx.beginPath();
        ctx.roundRect(2, 2, 596, 316, 29);
        ctx.fill();
        ctx.strokeStyle = "#b28a58";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "#234434";
        ctx.beginPath();
        ctx.roundRect(24, 24, 552, 272, 19);
        ctx.fill();
        const felt = ctx.createRadialGradient(320, 125, 10, 300, 150, 360);
        felt.addColorStop(0, "#39694e");
        felt.addColorStop(1, "#234936");
        ctx.fillStyle = felt;
        ctx.fillRect(42, 42, 516, 236);
        ctx.save();
        ctx.globalAlpha = .15;
        ctx.fillStyle = "#c2cfb3";
        for (let row = 46; row < 278; row += 4) {
            for (let column = 44 + row % 3; column < 558; column += 5) {
                ctx.fillRect(column, row, 1, 1);
            }
        }
        ctx.restore();
        ctx.strokeStyle = "#51775b";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(42, 42, 516, 236);

        for (const x of [105, 170, 235, 365, 430, 495]) {
            for (const y of [14, 306]) diamond(ctx, x, y);
        }
        for (const y of [90, 160, 230]) {
            for (const x of [14, 586]) diamond(ctx, x, y);
        }

        for (const x of [41, 300, 559]) {
            for (const y of [41, 279]) {
                const center = { x, y: x === 300 ? (y === 41 ? 32 : 288) : y };
                circle(ctx, center, x === 300 ? 16 : 20);
                ctx.fillStyle = "#0e1a15";
                ctx.fill();
                ctx.strokeStyle = "#56715b";
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }
        }
        circle(ctx, pocket, 18);
        ctx.strokeStyle = "#e7bb67";
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    function diamond(ctx, x, y) {
        ctx.fillStyle = "#d1b995";
        ctx.beginPath();
        ctx.moveTo(x, y - 3);
        ctx.lineTo(x + 4, y);
        ctx.lineTo(x, y + 3);
        ctx.lineTo(x - 4, y);
        ctx.closePath();
        ctx.fill();
    }

    function ball(ctx, point, isObject = false, size = radius) {
        if (size <= 0) return;
        ctx.save();
        ctx.shadowColor = "#0d241bb5";
        ctx.shadowBlur = 7;
        ctx.shadowOffsetY = 3;
        const fill = ctx.createRadialGradient(point.x - size * .3, point.y - size * .43, 0, point.x, point.y, size);
        fill.addColorStop(0, isObject ? "#ffe5a0" : "#ffffff");
        fill.addColorStop(1, isObject ? "#d39434" : "#c2d1bd");
        circle(ctx, point, size);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.restore();
        if (isObject && size > 7) {
            circle(ctx, point, size * .52);
            ctx.fillStyle = "#fff4d8";
            ctx.fill();
            label(ctx, "1", point, Math.round(size * .74), "#45331d");
        }
    }

    function target(ctx, point) {
        ctx.save();
        circle(ctx, point, radius - 1);
        ctx.fillStyle = "#e9f4e925";
        ctx.fill();
        ctx.strokeStyle = "#e9f4e9";
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.restore();
    }

    function label(ctx, text, point, size, color) {
        ctx.fillStyle = color;
        ctx.font = "700 " + size + "px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, point.x, point.y + .5);
    }

    function arrow(ctx, from, to, color) {
        segment(ctx, from, to, color);
        const angle = Math.atan2(to.y - from.y, to.x - from.x);
        segment(ctx, offset(to, angle - .49, -10), to, color);
        segment(ctx, offset(to, angle + .49, -10), to, color);
    }

    function paths(ctx, cue) {
        const angle = Math.atan2(ghost.y - cue.y, ghost.x - cue.x);
        segment(ctx, offset(cue, angle, radius), offset(ghost, angle, -radius), "#e8f4e7", [7, 6]);
        arrow(ctx, offset(object, heading, radius + 1), offset(pocket, heading, -24), "#efc56e");
    }

    return { radius, cueDistance, pocket, object, ghost, heading, distance, offset, setup, surface, ball, target, label, paths };
})();
