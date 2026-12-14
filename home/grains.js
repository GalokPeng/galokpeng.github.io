const field = document.querySelector('.grain-field');
const reduced = matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-data: reduce)');
const contrast = matchMedia('(forced-colors: active)');
const touch = matchMedia('(pointer: coarse)');
const source = new URL('./grain-renderer.js?v=mark-1', import.meta.url);

// Sample the same vector artwork as the wordmark once, at a fixed resolution.
// Only the alpha channel goes to the worker. No per-frame image reads.
async function logoMask() {
  const logo = document.querySelector('.wordmark img');
  const sample = document.createElement('canvas');
  sample.width = sample.height = 256;
  const ctx = sample.getContext('2d');
  await logo.decode();
  ctx.drawImage(logo, 0, 0, sample.width, sample.height);
  const pixels = ctx.getImageData(0, 0, sample.width, sample.height).data;
  return pixels.filter((_, index) => index % 4 === 3);
}

// Find the open space in the heading, in document coordinates. The mark
// scrolls away with the heading while the surrounding dust stays fixed.
function placement(heading, title) {
  const box = heading.getBoundingClientRect();
  const text = title.getBoundingClientRect();
  const top = document.querySelector('.masthead').getBoundingClientRect().bottom;
  let left = box.left, right = box.right, bottom = box.bottom, align = .5, vertical = .5;
  if (heading.matches('.intro')) {
    if (matchMedia('(max-width: 660px)').matches) {
      left = text.right;
      bottom = heading.querySelector('p').getBoundingClientRect().top;
      vertical = .56;
    } else {
      right = text.right;
      bottom = text.top;
      align = .55;
    }
  } else if (heading.matches('.reading-heading')) {
    bottom = text.top;
    left = heading.querySelector('time').getBoundingClientRect().right;
    align = 1;
  } else {
    left = text.right;
    const controls = title.nextElementSibling?.getBoundingClientRect();
    if (controls?.top >= text.bottom) {
      bottom = controls.top;
      vertical = .55;
    } else if (controls) right = controls.left;
    align = right === box.right ? .86 : .5;
  }
  const size = Math.max(0, Math.min(200, right - left - 8, (bottom - top) * .83));
  return [left + size / 2 + (right - left - size) * align, scrollY + top + (bottom - top) * vertical, size];
}

function connect(send) {
  const root = document.documentElement;
  const title = document.querySelector('main h1');
  const heading = title?.closest('.intro,.page-heading,.reading-heading');
  let end = 0, visible = true;
  function refresh() {
    const mark = heading ? placement(heading, title) : [0, 0, 0];
    end = mark[1] + mark[2];
    visible = scrollY < end;
    send({
      mark, scrollY,
      width: field.clientWidth,
      height: field.clientHeight,
      dpr: devicePixelRatio,
      dark: root.dataset.theme === 'dark',
      reduced: reduced.matches,
      hidden: document.hidden || contrast.matches,
      touch: touch.matches
    });
  }
  function move({isPrimary, clientX, clientY, pointerType}) {
    if (!isPrimary || reduced.matches || contrast.matches) return;
    send({type: 'pointer', x: clientX, y: clientY, duration: pointerType === 'touch' ? 400 : 740});
  }

  const layout = new ResizeObserver(refresh);
  for (const node of [field, heading, title]) if (node) layout.observe(node);
  window.addEventListener('scroll', () => {
    if (visible || scrollY < end) send({type: 'scroll', scrollY});
    visible = scrollY < end;
  }, {passive: true});
  new MutationObserver(refresh).observe(root, {attributes: true, attributeFilter: ['data-theme']});
  for (const media of [reduced, contrast, touch]) media.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pointermove', move, {passive: true});
  window.addEventListener('pointerdown', move, {passive: true});
  return refresh;
}

async function start() {
  const canvas = field.querySelector('canvas');
  const mask = await logoMask().catch(() => null);
  let update;
  const refresh = connect(message => update?.(message));
  let worker;
  async function local() {
    worker?.terminate();
    update = null;
    const {createField} = await import(source);
    // A transferred canvas can't acquire a new context on the main thread.
    const target = worker ? canvas.cloneNode() : canvas;
    if (worker) canvas.replaceWith(target);
    update = createField(target, mask);
    refresh();
  }

  if (!canvas.transferControlToOffscreen || !window.Worker) return local();
  try {
    worker = new Worker(source, {type: 'module', name: 'Galok grains'});
    worker.addEventListener('error', local, {once: true});
    const target = canvas.transferControlToOffscreen();
    worker.postMessage({canvas: target, mask}, [target]);
    update = message => worker.postMessage(message);
    refresh();
  } catch {
    await local();
  }
}

if (field) requestAnimationFrame(start);
