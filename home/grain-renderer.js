// Two loose sweeps of pigment. The same seed keeps the composition stable
// on navigation; only the uniforms change while the page is animating.
function particles(count) {
  let seed = 13371;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const data = new Float32Array(count * 5);
  for (let i = 0; i < data.length; i += 5) {
    let x = random() * 1.14 - .07;
    let y = random() * 1.14 - .07;
    const depth = random();
    let weight = .46;
    if (random() > .31) {
      const right = random() < .47;
      const t = random();
      const angle = -3.4 + t * 2.48;
      const spread = random() + random() + random() - 1.5;
      // A narrow edge folds back into a much more diffuse cloud.
      const band = random();
      const fold = Math.cos(t * 9.4);
      const radius = 1 + (band < .45 ? .38 * spread
        : band < .8 ? .085 * spread + .06 * fold
        : .032 * spread - .124 * fold);
      x = .455 + .5 * radius * Math.cos(angle);
      y = .66 + .59 * radius * Math.sin(angle) + .105 * t * t;
      if (right) {
        x = .976 - x * 1.12;
        y = 1.06 - y * 1.22;
      }
      weight = (.14 + .86 * Math.sin(t * Math.PI)) * (band < .45 ? .7 : 1);
    }
    data[i] = x;
    data[i + 1] = y;
    data[i + 2] = depth;
    data[i + 3] = random();
    data[i + 4] = weight;
  }
  return data;
}

const vertex = `
  attribute vec2 origin;
  attribute vec3 grain;
  uniform vec2 bounds;
  uniform float scale, time, dark;
  uniform vec4 focus;
  varying lowp vec4 pigment;

  void main() {
    float depth = grain.x;
    float phase = grain.y * 6.283185;
    float speed = time * (0.23 + 0.25 * depth);
    float span = min(960., min(bounds.x, bounds.y));
    vec2 pos = origin * bounds;
    // Long, coherent drift with a shorter, independent orbit per grain.
    float a = time * .19 + origin.x * 5. + origin.y * 3.;
    pos += span * (.018 + .013 * depth) * vec2(cos(a), sin(a - origin.y * 5.));
    pos += (2. + 8. * depth) * vec2(cos(phase + speed), sin(phase - speed));

    vec2 offset = pos - focus.xy;
    float inside = 1. - smoothstep(0., focus.z, length(offset));
    float lift = inside * focus.w * (.3 + .7 * depth);
    pos += lift * (offset * .95 + vec2(-offset.y, offset.x) * 1.35);
    float large = depth * depth * depth * depth;
    float diameter = .8 + 1.23 * large + lift * 1.15;
    float fade = mix(.5, 1., smoothstep(50., 130., pos.y)) * mix(.63, 1., smoothstep(480., 960., bounds.x));
    float alpha = (.2 + .31 * large) * grain.z * fade + lift * .28;
    vec3 ink = mix(vec3(.08,.23,.66), vec3(.50,.70,1.), dark);
    vec3 gold = mix(vec3(.75,.38,.12), vec3(1.,.75,.45), dark);
    vec3 color = mix(ink, gold, step(.928, grain.y));
    pigment = vec4(color * alpha, alpha);
    gl_Position = vec4((pos / bounds * 2. - 1.) * vec2(1.,-1.), 0., 1.);
    gl_PointSize = scale * diameter + 1.;
  }
`;

const fragment = `
  precision mediump float;
  varying lowp vec4 pigment;
  void main() {
    float r = length(gl_PointCoord - .5);
    gl_FragColor = pigment * (1. - smoothstep(.08, .5, r));
  }
`;

function renderer(canvas) {
  const gl = canvas.getContext('webgl', {
    alpha: true, depth: false, antialias: false, powerPreference: 'low-power'
  });
  if (!gl) {
    // Keep a still stipple on browsers with GPU rendering disabled.
    const ctx = canvas.getContext('2d');
    return (data, scale, dark) => {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = dark ? '#aacaff' : '#1943bd';
      for (let i = 0; i < data.length; i += 5) {
        ctx.globalAlpha = data[i + 4] * .28;
        const size = (.7 + data[i + 2]) * scale;
        ctx.fillRect(data[i] * canvas.width, data[i + 1] * canvas.height, size, size);
      }
    };
  }

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return () => {};
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  for (const [name, size, offset] of [['origin', 2, 0], ['grain', 3, 8]]) {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 20, offset);
  }
  const uniform = name => gl.getUniformLocation(program, name);
  const bounds = uniform('bounds'), density = uniform('scale'), night = uniform('dark');
  const clock = uniform('time'), focus = uniform('focus');
  let previous;
  function draw(data, scale, dark, time, pointer) {
    if (previous !== data) {
      previous = data;
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(bounds, canvas.width / scale, canvas.height / scale);
    gl.uniform1f(density, scale);
    gl.uniform1f(night, dark);
    gl.uniform1f(clock, time);
    gl.uniform4fv(focus, pointer);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, data.length / 5);
  }
  draw.animated = true;
  return draw;
}

// One renderer for the worker and for browsers without OffscreenCanvas.
export function createField(canvas) {
  const pointer = new Float32Array(4);
  let draw = renderer(canvas);
  let data, scale, dark, animate, slow, frame, last = 0, time = 0, until = 0, x = 0, y = 0;

  function paint() {
    draw(data, scale, dark, time, pointer);
  }
  function tick(now) {
    const active = now < until;
    const dt = now - last;
    // Let the logo have most of the frame budget when nobody is pointing.
    const interval = active || pointer[3] ? (slow ? 31 : 15) : (slow ? 65 : 40);
    if (dt >= interval) {
      last = now;
      const step = Math.min(dt, 80);
      time += step / 1000;
      const follow = 1 - Math.exp(-step / 82);
      pointer[0] += (x - pointer[0]) * follow;
      pointer[1] += (y - pointer[1]) * follow;
      pointer[3] += (Number(active) - pointer[3]) * (1 - Math.exp(-step / (active ? 125 : 330)));
      if (!active && pointer[3] < .01) pointer[3] = 0;
      paint();
    }
    frame = requestAnimationFrame(tick);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    pointer[3] = until = 0;
    last = performance.now();
    paint();
    if (animate && draw.animated) frame = requestAnimationFrame(tick);
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    cancelAnimationFrame(frame);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    draw = renderer(canvas);
    refresh();
  });

  return function update(message) {
    if (message.type === 'pointer') {
      x = message.x;
      y = message.y;
      if (!pointer[3]) {
        pointer[0] = x;
        pointer[1] = y;
      }
      until = performance.now() + message.duration;
      return;
    }

    cancelAnimationFrame(frame);
    const {width, height, dpr, hidden} = message;
    animate = !hidden && !message.reduced;
    if (hidden || !width || !height) return;
    dark = message.dark;
    slow = message.touch;
    scale = Math.min(dpr, 2, Math.sqrt(2000000 / (width * height)));
    const w = Math.round(width * scale), h = Math.round(height * scale);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const count = Math.min(96000, Math.round(width * height * .074));
    if (!data || data.length !== count * 5) data = particles(count);
    pointer[2] = Math.min(190, width * .28);
    refresh();
  };
}

if (typeof document === 'undefined') {
  let update;
  self.onmessage = ({data}) => {
    if (data.canvas) update = createField(data.canvas);
    else update(data);
  };
}
