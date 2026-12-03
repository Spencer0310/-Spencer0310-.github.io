/*
  turtle-lite.js
  A tiny turtle-graphics engine so the Python turtle projects can run in a web page.
  It follows Python's turtle rules: the origin (0, 0) is the center of the screen,
  y points up, heading 0 is east, and left() turns counter-clockwise.
  Used by project1.html and project3.html.
*/

const CANVAS_W = 800;
const CANVAS_H = 600;

class Turtle {
    constructor() {
        this.x = 0;
        this.y = 0;
        this.heading = 0;
        this.pen_color = "black";
        this.fill_color = "black";
        this.pen_size = 1;
        this.shapes = [];   // finished shapes, in the order they were drawn
        this._open = null;  // the shape currently being filled
    }

    _move_to(x, y) {
        this.x = x;
        this.y = y;
        if (this._open) this._open.points.push([x, y]);
    }

    forward(distance) {
        const r = (this.heading * Math.PI) / 180;
        this._move_to(this.x + distance * Math.cos(r), this.y + distance * Math.sin(r));
    }

    left(angle) {
        this.heading = (((this.heading + angle) % 360) + 360) % 360;
    }

    right(angle) {
        this.left(-angle);
    }

    setheading(angle) {
        this.heading = ((angle % 360) + 360) % 360;
    }

    // Moving with the pen up or down only matters for outlines; every shape in
    // these projects is filled, so the outline is drawn with the shape itself.
    penup() {}
    pendown() {}

    goto(x, y) {
        this._move_to(x, y);
    }

    color(c) {
        this.pen_color = c;
        this.fill_color = c;
    }

    pencolor(c) {
        this.pen_color = c;
    }

    fillcolor(c) {
        this.fill_color = c;
    }

    pensize(n) {
        this.pen_size = n;
    }

    begin_fill() {
        this._open = {
            type: "fill",
            points: [[this.x, this.y]],
            fill: this.fill_color,
            stroke: this.pen_color,
            width: this.pen_size,
        };
    }

    end_fill() {
        if (this._open) {
            this.shapes.push(this._open);
            this._open = null;
        }
    }

    // Counter-clockwise circle whose center is on the turtle's left, like Python's circle(radius)
    circle(radius, steps = 72) {
        const h = (this.heading * Math.PI) / 180;
        const cx = this.x + radius * Math.cos(h + Math.PI / 2);
        const cy = this.y + radius * Math.sin(h + Math.PI / 2);
        const start = h - Math.PI / 2;
        for (let i = 1; i <= steps; i++) {
            const a = start + (2 * Math.PI * i) / steps;
            this._move_to(cx + radius * Math.cos(a), cy + radius * Math.sin(a));
        }
    }

    write(text, font) {
        this.shapes.push({
            type: "text",
            text: text,
            x: this.x,
            y: this.y,
            color: this.pen_color,
            font: font,
        });
    }
}

// Tk's "gray" is lighter than CSS gray, so match what Python's turtle shows.
function css_color(name) {
    return name === "gray" ? "#bebebe" : name;
}

function render(canvas, background, shapes) {
    const ctx = canvas.getContext("2d");
    const scale = canvas.width / CANVAS_W;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = css_color(background);
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.lineJoin = "round";

    for (const s of shapes) {
        if (s.type === "fill") {
            ctx.beginPath();
            s.points.forEach(([x, y], i) => {
                const px = CANVAS_W / 2 + x;
                const py = CANVAS_H / 2 - y;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            });
            ctx.closePath();
            ctx.fillStyle = css_color(s.fill);
            ctx.fill();
            ctx.strokeStyle = css_color(s.stroke);
            ctx.lineWidth = s.width;
            ctx.stroke();
        } else if (s.type === "text") {
            ctx.fillStyle = css_color(s.color);
            ctx.font = `${s.font[2]} ${s.font[1]}px ${s.font[0]}`;
            ctx.textBaseline = "alphabetic";
            ctx.fillText(s.text, CANVAS_W / 2 + s.x, CANVAS_H / 2 - s.y);
        }
    }
}

// Reveal the shapes one at a time so the picture builds up like the turtle window does.
function play(canvas, background, shapes, delay_ms, is_active) {
    return new Promise((resolve) => {
        let shown = 0;
        function step() {
            if (!is_active()) return resolve();
            render(canvas, background, shapes.slice(0, shown));
            if (shown < shapes.length) {
                shown += 1;
                setTimeout(step, delay_ms);
            } else {
                resolve();
            }
        }
        step();
    });
}

function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

const prefers_reduced_motion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
