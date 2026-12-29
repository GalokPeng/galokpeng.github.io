import {localized as tr} from '/home/language.js';
import {createStage} from './stage.js';

const pad = (n) => String(n).padStart(2, '0');
const clock = (t) => pad(Math.floor(t / 60)) + ':' + pad(Math.floor(t % 60));

export function playLesson(scenes, drawings, onRead) {
  const root = document.querySelector('.lesson');
  const $ = (selector) => root.querySelector(selector);
  const theatre = $('.theatre'),
    audio = $('audio'),
    screen = $('.screen');
  const slider = $('.timeline input'),
    list = $('#scene-list'),
    chapters = $('.chapters');
  const track = $('.segments'),
    head = $('.playhead'),
    counter = $('.elapsed');
  const toggle = $('.toggle'),
    sound = $('.sound'),
    expand = $('.expand');
  const auto = $('.continuous input'),
    caption = $('.subtitles');
  const stage = createStage($('canvas'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const headings = document.querySelectorAll('.prose h2[id]');
  const topics = [...document.querySelectorAll('.prose h3[id]')];
  function sectionTarget(section) {
    if (/^\d+$/.test(section)) return headings[Number(section) - 1];
    if (/^\d+\.\d+$/.test(section)) return topics.find(h => h.textContent.startsWith(section + ' '));
    return document.getElementById(section);
  }
  let total = 0;
  const entries = scenes.map(({title, section, cues}, i) => {
    const start = total;
    total = cues.at(-1)[0];
    const segment = document.createElement('i');
    segment.style.flex = String(total - start);
    const fill = document.createElement('b');
    segment.append(fill);
    track.append(segment);
    const button = document.createElement('button');
    button.innerHTML = '<small>' + pad(i + 1) + '</small>';
    button.append(title);
    button.onclick = () => {
      list.hidden = true;
      chapters.setAttribute('aria-expanded', 'false');
      chapters.focus({preventScroll: true});
      jump(i);
    };
    list.append(button);
    const target = sectionTarget(section);
    return {start, end: total, button, fill, anchor: '#' + (target?.id || 'original')};
  });
  slider.max = total;
  const locate = (t) => (t >= total ? scenes.length - 1 : entries.findIndex((e) => e.end > t));
  let index = 0,
    width = 0,
    time = 0,
    speed = 1,
    frame,
    last,
    previousCue;
  let wanted = !reduced.matches,
    visible = false,
    running = false,
    voiced = true;
  let request = 0,
    stalled = 0,
    scrubbing = false;
  const current = () => entries[index];
  const isFull = () => document.fullscreenElement === theatre || theatre.classList.contains('expanded');
  function label(button, text, path) {
    button.title = text;
    button.setAttribute('aria-label', text);
    if (path) button.querySelector('svg').innerHTML = path;
  }
  function controls() {
    const playing = wanted && list.hidden;
    label(
      toggle,
      playing ? tr('暂停', 'Pause') : tr('播放', 'Play'),
      playing
        ? '<path fill="currentColor" d="M6 5h3v14H6zm9 0h3v14h-3z"/>'
        : '<path fill="currentColor" d="M7 4v16l13-8Z"/>',
    );
    label(
      sound,
      voiced ? tr('关闭解说', 'Mute narration') : tr('开启解说', 'Enable narration'),
      '<path d="M11 4 5 9H2v6h3l6 5Z"/>' +
        (voiced ? '<path d="M15 8q4 4 0 8m3-11q7 7 0 14"/>' : '<path d="m16 9 6 6m-6 0 6-6"/>'),
    );
    $('.sound span').textContent = voiced ? tr('解说', 'Voice') : tr('开启解说', 'Unmute');
    sound.setAttribute('aria-pressed', voiced);
    label(
      expand,
      isFull() ? tr('退出全屏', 'Exit full screen') : tr('全屏', 'Full screen'),
      isFull()
        ? '<path d="M3 8h5V3m8 0v5h5m0 8h-5v5m-8 0v-5H3"/>'
        : '<path d="M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5"/>',
    );
    $('.scene-source span').textContent = tr('阅读本段原文', 'Read this section');
    for (const button of root.querySelectorAll('button[aria-label]'))
      button.title = button.getAttribute('aria-label');
  }
  function select(i) {
    index = i;
    previousCue = null;
    $('.scene-number').textContent = pad(i + 1) + ' / ' + pad(entries.length);
    $('.scene-head h2').textContent = scenes[i].title;
    $('.scene-source').href = current().anchor;
    $('.previous').disabled = i === 0;
    $('.next').disabled = i === entries.length - 1;
    entries.forEach(({button, fill}, n) => {
      if (i === n) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
      fill.style.transform = 'scaleX(' + Number(n < i) + ')';
    });
  }
  function render() {
    const {key, cues} = scenes[index];
    const {start, end, fill} = current();
    const beat = time >= end ? cues.length - 1 : cues.findIndex(([until]) => time < until);
    const from = beat ? cues[beat - 1][0] : start;
    const progress = (time - from) / (cues[beat][0] - from);
    const changed = previousCue !== cues[beat];
    if (changed) {
      previousCue = cues[beat];
      caption.textContent = previousCue[1];
    }
    if (!reduced.matches || changed) stage.paint(drawings[key], beat, progress, time - start, reduced.matches);
    fill.style.transform = 'scaleX(' + (time - start) / (end - start) + ')';
    slider.value = time;
    head.style.transform = 'translateX(' + (time / total) * width + 'px)';
    const elapsed = clock(time) + ' / ' + clock(total);
    if (counter.textContent !== elapsed) {
      counter.textContent = elapsed;
      slider.setAttribute('aria-valuetext', elapsed + ' ' + scenes[index].title);
    }
  }

  // Audio is the master clock when available. If autoplay is denied or the
  // file stalls, switch to the same timeline silently without skipping a cue.
  let localTrack;
  const unseekable = () => audio.readyState && audio.seekable.length && !audio.seekable.end(0);
  audio.addEventListener('loadedmetadata', () => {
    // Audio may first load midway through the lesson after the user unmutes.
    if (running && voiced && time > 0 && unseekable() && !localTrack) sync();
  });
  async function startAudio(id) {
    // Some static preview servers send a whole MP3 without handling Range.
    // A Blob gives the browser a seekable track in that case.
    if (time > 0 && unseekable()) {
      audio.pause();
      localTrack ??= fetch(audio.src)
        .then((r) => {
          if (!r.ok) throw Error('Missing narration');
          return r.blob();
        })
        .then((blob) => URL.createObjectURL(blob));
      const src = await localTrack;
      if (id !== request) return;
      audio.src = src;
    }
    if (Math.abs(audio.currentTime - time) > 0.04) audio.currentTime = time;
    audio.playbackRate = speed;
    await audio.play();
  }
  function sync() {
    const id = ++request;
    running = wanted && visible && !document.hidden && list.hidden && !scrubbing;
    cancelAnimationFrame(frame);
    last = performance.now();
    stalled = 0;
    if (running && voiced) {
      startAudio(id).catch(() => {
        if (id !== request) return;
        voiced = false;
        sync();
      });
    } else audio.pause();
    controls();
    if (running) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    const dt = Math.max(0, (now - last) / 1000);
    last = now;
    if (voiced) {
      const position = audio.ended ? total : audio.currentTime;
      stalled = position <= time ? stalled + dt : 0;
      if (stalled > 3) {
        voiced = false;
        sync();
        return;
      }
      if (!audio.seeking) time = Math.max(time, position);
    } else time += dt * speed;
    if (time >= current().end) {
      if (!auto.checked || time >= total) {
        time = current().end;
        wanted = false;
        render();
        sync();
        return;
      }
      select(locate(time));
    }
    render();
    frame = requestAnimationFrame(tick);
  }
  function jump(i) {
    select(i);
    time = current().start;
    wanted = true;
    render();
    sync();
  }
  function playPause() {
    if (time >= current().end) return jump((index + 1) % scenes.length);
    wanted = !wanted;
    sync();
  }
  function menu(open) {
    list.hidden = !open;
    chapters.setAttribute('aria-expanded', open);
    sync();
    if (open) {
      list.scrollTop = current().button.offsetTop - list.clientHeight / 3;
      current().button.focus({preventScroll: true});
    } else chapters.focus({preventScroll: true});
  }
  toggle.onclick = playPause;
  screen.onclick = () => (list.hidden ? playPause() : menu(false));
  $('.previous').onclick = () => jump(index - 1);
  $('.next').onclick = () => jump(index + 1);
  $('.replay').onclick = () => jump(index);
  $('.scene-source').onclick = (event) => {
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey) onRead?.(scenes[index].key);
  };
  chapters.onclick = () => menu(list.hidden);
  sound.onclick = () => {
    voiced = !voiced;
    sync();
  };
  $('.speed').onclick = (event) => {
    const rates = [1, 1.25, 1.5, 2, 0.75];
    speed = rates[(rates.indexOf(speed) + 1) % rates.length];
    event.currentTarget.textContent = speed + '×';
    audio.playbackRate = speed;
  };
  slider.onpointerdown = () => {
    scrubbing = true;
    sync();
  };
  slider.onkeydown = (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    slider.value = time + (['ArrowLeft', 'ArrowDown'].includes(event.key) ? -5 : 5);
    slider.dispatchEvent(new Event('input'));
  };
  function release() {
    if (!scrubbing) return;
    scrubbing = false;
    sync();
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('blur', release);
  slider.oninput = () => {
    time = Number(slider.value);
    const i = locate(time);
    if (i !== index) select(i);
    if (time === total && !scrubbing) wanted = false;
    render();
    if (!scrubbing) sync();
  };
  slider.onpointermove = (event) => {
    if (event.pointerType !== 'mouse') return;
    const box = slider.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    const tip = $('.timeline output');
    tip.hidden = false;
    tip.textContent = clock(ratio * total) + '  ' + scenes[locate(ratio * total)].title;
    const edge = tip.offsetWidth / 2;
    tip.style.left = Math.max(edge, Math.min(box.width - edge, ratio * box.width)) + 'px';
  };
  slider.onpointerleave = () => {
    $('.timeline output').hidden = true;
  };
  expand.onclick = async () => {
    if (document.fullscreenElement === theatre) await document.exitFullscreen();
    else if (theatre.classList.contains('expanded')) theatre.classList.remove('expanded');
    else {
      try {
        await theatre.requestFullscreen();
      } catch {
        theatre.classList.add('expanded');
      }
    }
    controls();
  };
  document.addEventListener('fullscreenchange', controls);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !list.hidden) menu(false);
    else if (event.key === 'Escape') {
      theatre.classList.remove('expanded');
      controls();
    }
    if (
      !visible ||
      !list.hidden ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      event.target.closest('button,input,select,summary,a,[contenteditable]')
    )
      return;
    if (event.key === ' ') {
      event.preventDefault();
      playPause();
    }
  });
  document.addEventListener('pointerdown', (e) => {
    if (!list.hidden && !list.contains(e.target) && !chapters.contains(e.target)) menu(false);
  });
  document.addEventListener('indexlanguagechange', controls);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', (event) => {
    visible = false;
    sync();
    if (!event.persisted && localTrack)
      localTrack.then(
        (url) => URL.revokeObjectURL(url),
        () => {},
      );
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) wanted = false;
    sync();
    previousCue = null;
    render();
  });
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= 0.35;
      sync();
    },
    {threshold: 0.35},
  );
  window.addEventListener('pageshow', () => {
    observer.disconnect();
    observer.observe(theatre);
  });
  select(0);
  controls();
  root.hidden = false;
  const resize = new ResizeObserver(() => {
    width = track.getBoundingClientRect().width;
    previousCue = null;
    render();
  });
  resize.observe(screen);
  resize.observe(track);
  observer.observe(theatre);
  if (location.hash) {
    try {
      document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
    } catch {
      /* Ignore malformed fragments. */
    }
  } else if (!scrollY && matchMedia('(max-height: 540px) and (orientation: landscape)').matches) {
    window.scrollTo(0, theatre.getBoundingClientRect().top);
  }
}
