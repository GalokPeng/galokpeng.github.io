// One drawing surface per article. All coordinates use a logical 800 × 320
// stage. Scenes are pure functions of cue time so seeking can redraw any frame.
export const ice = '#ebf6ff',
  pale = '#abc7e9',
  blue = '#73acff',
  aqua = '#62efe0',
  amber = '#ffb36b',
  purple = '#b5a0ff',
  line = '#38587f',
  dark = '#0e2342';
export const colors = [blue, aqua, amber, purple];
export const clamp = (n) => Math.max(0, Math.min(n, 1));
export const ease = (n) => ((n = clamp(n)), n * n * (3 - 2 * n));
export const range = (n, fn) => {
  for (let i = 0; i < n; i++) fn(i);
};
export let c, beat, t, u, pulse, mobile;
export const at = (start, span = 0.55) => ease((t - start) / span);
export function createStage(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    paint(scene, part, fraction, seconds, reduced) {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      const dpi = Math.min(devicePixelRatio, 2.5);
      if (canvas.width !== Math.round(w * dpi) || canvas.height !== Math.round(h * dpi)) {
        canvas.width = Math.round(w * dpi);
        canvas.height = Math.round(h * dpi);
      }
      c = ctx;
      mobile = w < 640 && h > w * 0.48;
      const scale = Math.min(w / 800, h / (mobile ? 455 : 320));
      const sy = mobile ? scale * 1.38 : scale;
      c.setTransform(dpi * scale, 0, 0, dpi * sy, (dpi * (w - scale * 800)) / 2, (dpi * (h - sy * 320)) / 2);
      c.clearRect(-800, -800, 2400, 1920);
      c.lineCap = c.lineJoin = 'round';
      beat = part;
      u = reduced ? 0.98 : fraction;
      t = part + u;
      pulse = reduced ? 0.5 : seconds;
      scene();
    },
  };
}
export function group(alpha, fn) {
  if (alpha <= 0) return;
  c.save();
  c.globalAlpha *= clamp(alpha);
  fn();
  c.restore();
}
export function text(value, x, y, size = 21, color = ice, weight = 550, max = 780, align = 'center') {
  c.save();
  c.translate(x, y);
  if (mobile) c.scale(1, 0.8);
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.font = weight + ' ' + size * (mobile ? 1.21 : 1) + 'px "DM Sans","Microsoft YaHei",system-ui,sans-serif';
  c.fillStyle = color;
  c.fillText(value, 0, 0, max);
  c.restore();
}
export function stroke(points, color = line, width = 2, dash = []) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.setLineDash(dash);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
  c.setLineDash([]);
}
export function polygon(points, fill, edge) {
  c.beginPath();
  for (const p of points) c.lineTo(...p);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = 1.3;
    c.stroke();
  }
}
export function rect(x, y, w, h, fill, edge, r = 8) {
  if (w <= 0 || h <= 0) return;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = 1.6;
    c.stroke();
  }
}
export function dot(x, y, r, color, glow = 0) {
  if (r <= 0) return;
  c.save();
  if (glow) {
    c.shadowBlur = glow;
    c.shadowColor = color;
  }
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
  c.restore();
}
export function arrow(x, y, X, Y, color = aqua, progress = 1) {
  const dx = (X - x) * progress,
    dy = (Y - y) * progress;
  stroke(
    [
      [x, y],
      [x + dx, y + dy],
    ],
    color,
    2.5,
  );
  group(progress * 5, () => {
    c.translate(x + dx, y + dy);
    c.rotate(Math.atan2(dy, dx));
    stroke(
      [
        [-11, -7],
        [0, 0],
        [-11, 7],
      ],
      color,
      2.5,
    );
  });
}
export function packet(x, y, X, Y, color = aqua, offset = 0) {
  const r = (pulse * 0.56 + offset) % 1;
  dot(x + (X - x) * r, y + (Y - y) * r, 4.5, color, 12);
}
export function tag(label, x, y, w, color = blue, h = 48, size = 21) {
  rect(x - w / 2, y - h / 2, w, h, dark, color + 'be', 10);
  rect(x - w / 2, y - h / 2, w, h, color + '18', null, 10);
  text(label, x, y + 1, size, color, 600, w - 14);
}
export function grid(x, y, cols, rows, stepX, stepY, color, gap = 3) {
  range(rows * cols, (i) => {
    const ink = typeof color === 'function' ? color(i) : color;
    rect(
      x + (i % cols) * stepX,
      y + Math.floor(i / cols) * stepY,
      stepX - gap,
      stepY - gap,
      ink,
      null,
      Math.min(4, stepX / 5),
    );
  });
}
export function bar(x, y, w, h, parts) {
  rect(x, y, w, h, '#243f63', null, 5);
  let left = x;
  parts.forEach(([ratio, color]) => {
    const width = w * ratio;
    rect(left, y, width - 1, h, color, null, Math.min(5, width / 3));
    left += width;
  });
}
export function plot(rows, max, heading = '', foot = '', start = 0, step = 0.6) {
  text(heading, 400, 30, 23, pale);
  const dy = 213 / rows.length;
  rows.forEach(([name, val, display, color], i) => {
    const f = at(start + i * step, 0.55),
      y = 52 + dy * (i + 0.5);
    text(name, 183, y, 22, ice, 550, 170, 'right');
    bar(205, y - 10, 400, 20, [[(val / max) * f, color]]);
    group(0.33 + 0.67 * f, () => text(display, 629, y, 22, color, 650, 165, 'left'));
  });
  text(foot, 400, 294, 22, aqua);
}

// A stack of translucent routed layers, including circuit traces on its top face.
export function stack(x, y, w, count, color, depth = 17, active = 0) {
  const a = w / 2,
    b = w * 0.207;
  group(1, () => {
    c.translate(x, y);
    c.scale(1, mobile ? 0.85 : 1);
    for (let i = 0; i < Math.ceil(count); i++) {
      const q = clamp(count - i),
        z = -(i + q - 1) * depth,
        h = depth * 0.79 * q;
      const top = [
        [0, z - b],
        [a, z],
        [0, z + b],
        [-a, z],
      ];
      const side = c.createLinearGradient(-a, z, a, z);
      side.addColorStop(0, '#123468');
      side.addColorStop(0.5, color + '96');
      side.addColorStop(1, '#102546');
      polygon(
        [
          [-a, z],
          [0, z + b],
          [a, z],
          [a, z + h],
          [0, z + b + h],
          [-a, z + h],
        ],
        side,
        color + 'b0',
      );
      polygon(
        [
          [0, z + b],
          [a, z],
          [a, z + h],
          [0, z + b + h],
        ],
        '#04173c7a',
      );
      const cap = c.createLinearGradient(-a, z - b, a, z + b);
      cap.addColorStop(0, '#183666');
      cap.addColorStop(1, color + 'ba');
      polygon(top, cap, color);
      if (q > 0.6) range(3, (j) => dot(-a + 10 + j * 7, z + 10 + j * 2.9, 1.55, active ? ice : color));
      if (i === Math.ceil(count) - 1) {
        range(3, (j) => {
          const k = (j + 1) * 0.25;
          stroke(
            [
              [-a * k, z - b * (1 - k)],
              [a * (1 - k), z + b * k],
            ],
            '#cde7ff54',
            1,
          );
          stroke(
            [
              [a * k, z - b * (1 - k)],
              [-a * (1 - k), z + b * k],
            ],
            '#cde7ff54',
            1,
          );
        });
        const chip = [
          [0, z - b * 0.48],
          [a * 0.48, z],
          [0, z + b * 0.48],
          [-a * 0.48, z],
        ];
        polygon(chip, '#163969', color);
        if (active)
          group(active, () => {
            c.shadowColor = color;
            c.shadowBlur = 18;
            polygon(chip, color, ice);
          });
      }
    }
  });
}
export function icon(type, x, y, color) {
  group(1, () => {
    c.translate(x, y);
    if (mobile) c.scale(1, 0.78);
    if (type === 'model') return stack(0, 20, 110, 3, color, 15, 1);
    if (type === 'data')
      return range(3, (i) => {
        const yy = 14 - i * 23;
        rect(-38, yy, 76, 23, color + '35', color, 6);
        dot(-25, yy + 11, 3, color);
        stroke(
          [
            [-12, yy + 11],
            [22, yy + 11],
          ],
          color,
          3,
        );
      });
    if (type === 'chart') {
      [30, 55, 42, 76].forEach((v, i) => rect(i * 24 - 44, 37 - v, 15, v * (0.78 + 0.22 * u), color));
      return;
    }
    if (type === 'check' || type === 'stop') {
      dot(0, 0, 41, color + '22');
      if (type === 'check')
        stroke(
          [
            [-22, 0],
            [-6, 16],
            [24, -18],
          ],
          color,
          7,
        );
      else {
        stroke(
          [
            [-16, -16],
            [16, 16],
          ],
          color,
          6,
        );
        stroke(
          [
            [16, -16],
            [-16, 16],
          ],
          color,
          6,
        );
      }
      return;
    }
    if (type === 'tune')
      return range(3, (i) => {
        stroke(
          [
            [-44, i * 28 - 28],
            [44, i * 28 - 28],
          ],
          color,
          3,
        );
        dot(29 * Math.sin(i * 4 + pulse * 0.7), i * 28 - 28, 9, color);
      });
    if (type === 'lens') {
      stroke(
        [
          [15, 12],
          [39, 36],
        ],
        color,
        10,
      );
      dot(-7, -8, 35, color);
      dot(-7, -8, 29, dark);
      range(3, (i) =>
        stroke(
          [
            [-23, -17 + i * 10],
            [9, -17 + i * 10],
          ],
          color,
          3,
        ),
      );
      return;
    }
    if (type === 'file') {
      rect(-32, -41, 64, 82, color + '20', color);
      range(4, (i) =>
        stroke(
          [
            [-19, -21 + i * 14],
            [i === 3 ? 5 : 19, -21 + i * 14],
          ],
          color,
          3,
        ),
      );
      return;
    }
    text(type, 0, 0, 36, color, 650, 135);
  });
}
// A moving packet bridges adjacent operations as the narration reaches them.
export function flow(steps, foot = '') {
  const spacing = 750 / steps.length;
  const y = foot ? 113 : 137;
  steps.forEach(([symbol, name, detail], i) => {
    const x = 400 + spacing * (i - (steps.length - 1) / 2),
      color = colors[i];
    const q = at(i - 0.26, 0.54);
    group(0.3 + 0.7 * q, () => {
      if (i) {
        const a = x - spacing + 65,
          b = x - 65;
        stroke(
          [
            [a, y],
            [b, y],
          ],
          line,
          2,
          [5, 7],
        );
        arrow(a, y, b, y, color, q);
        if (beat === i) packet(a, y, b, y, color);
      }
      group(1, () => {
        c.translate(x, y);
        c.scale(0.87 + 0.13 * q, 0.87 + 0.13 * q);
        icon(symbol, 0, 0, color);
      });
      text(name, x, y + 80, 23, ice, 600, spacing - 12);
      text(detail, x, y + 116, 20, color, 500, spacing - 8);
    });
  });
  if (foot) text(foot, 400, 286, 22, aqua);
}
