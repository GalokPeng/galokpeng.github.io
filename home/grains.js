const field = document.querySelector('.grain-field');
const reduced = matchMedia('(prefers-reduced-motion: reduce), (prefers-reduced-data: reduce)');
const contrast = matchMedia('(forced-colors: active)');
const touch = matchMedia('(pointer: coarse)');
const source = new URL('./grain-renderer.js?v=13', import.meta.url);

function connect(send) {
  const root = document.documentElement;
  function refresh() {
    send({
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

  new ResizeObserver(refresh).observe(field);
  new MutationObserver(refresh).observe(root, {attributes: true, attributeFilter: ['data-theme']});
  for (const media of [reduced, contrast, touch]) media.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pointermove', move, {passive: true});
  window.addEventListener('pointerdown', move, {passive: true});
  return refresh;
}

async function start() {
  const canvas = field.querySelector('canvas');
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
    update = createField(target);
    refresh();
  }

  if (!canvas.transferControlToOffscreen || !window.Worker) return local();
  try {
    worker = new Worker(source, {type: 'module', name: 'Galok grains'});
    worker.addEventListener('error', local, {once: true});
    const target = canvas.transferControlToOffscreen();
    worker.postMessage({canvas: target}, [target]);
    update = message => worker.postMessage(message);
    refresh();
  } catch {
    await local();
  }
}

if (field) requestAnimationFrame(start);
