(() => {
  const { frame, chapters, duration } = DutaMotion;
  const controls = document.getElementById('controls');
  const toggle = document.getElementById('toggle');
  const playhead = document.getElementById('playhead');
  const clock = document.getElementById('clock');
  const scene = document.getElementById('scene');
  const compact = matchMedia('(max-width: 590px)');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const format = seconds => '0:' + String(Math.floor(seconds)).padStart(2, '0');
  let time = reduceMotion.matches ? chapters[0].still : 0;
  let playing = !reduceMotion.matches;
  let previous = null, handle;
  const buttons = chapters.map((chapter, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = chapter.label;
    const end = chapters[i+1]?.start ?? duration;
    button.style.width = (end - chapter.start) / duration * 100 + '%';
    button.addEventListener('click', () => {
      seek(playing ? chapter.start + 0.08 : chapter.still);
    });
    controls.querySelector('.chapters').append(button);
    return button;
  });

  let lastFrame = '';
  function paint() {
    const renderTime = playing ? time : Math.min(time,duration - 0.35);
    const svg = frame(renderTime,compact.matches);
    if (lastFrame !== svg) {
      scene.innerHTML = svg;
      lastFrame = svg;
    }
    playhead.value = time;
    playhead.style.setProperty('--time', time/duration*100 + '%');
    const value = format(time) + ' / ' + format(duration);
    if (clock.textContent !== value) clock.textContent = value;
    const active = chapters.reduce((k,c,i) => time >= c.start ? i : k, 0);
    buttons.forEach((button,i) => {
      if (i === active) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    });
    playhead.setAttribute('aria-valuetext', chapters[active].label + ', ' + Math.floor(time) + ' seconds');
  }
  function tick(now) {
    if (previous === null || now-previous >= 1000/30 - 1) {
      if (previous !== null) time = (time + (now-previous)/1000) % duration;
      previous = now;
      paint();
    }
    handle = requestAnimationFrame(tick);
  }
  function seek(position) {
    previous = null;
    time = position;
    paint();
  }
  function setPlaying(value) {
    cancelAnimationFrame(handle);
    playing = value;
    previous = null;
    toggle.classList.toggle('paused', !value);
    toggle.title = value ? 'Pause animation' : 'Play animation';
    toggle.setAttribute('aria-label',toggle.title);
    if (value && !document.hidden) handle = requestAnimationFrame(tick);
  }

  playhead.max = duration;
  playhead.addEventListener('input', () => {
    setPlaying(false);
    seek(Number(playhead.value));
  });
  toggle.addEventListener('click', () => setPlaying(!playing));
  scene.addEventListener('click', () => setPlaying(!playing));
  document.getElementById('replay').addEventListener('click', () => {
    seek(0);
    setPlaying(true);
  });
  document.addEventListener('visibilitychange', () => setPlaying(playing));
  compact.addEventListener('change', paint);
  reduceMotion.addEventListener('change', () => {
    if (reduceMotion.matches) setPlaying(false);
  });
  controls.hidden = false;
  paint();
  setPlaying(playing);
})();
