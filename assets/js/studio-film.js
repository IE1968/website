(() => {
  const film = document.querySelector('[data-studio-film]');
  if (!film) return;

  const play = film.querySelector('[data-studio-play]');
  const restart = film.querySelector('[data-studio-restart]');
  const timeline = film.querySelector('[data-studio-timeline]');
  const clock = film.querySelector('[data-studio-time]');
  if (!play || !restart || !timeline || !clock) return;

  const video = film.querySelector('video[data-studio-video]');
  const progress = film.querySelector('[data-studio-progress]') || film;
  const stage = film.querySelector('[data-studio-stage]') || film;
  const panels = [...film.querySelectorAll('[data-studio-chapter]')];
  const jumps = [...film.querySelectorAll('[data-studio-jump]')];
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const chapters = [0, 4, 8, 12.5, 17];
  const duration = 22;
  const reviewStart = chapters.at(-1);
  const reviewFadeDuration = 0.75;

  let position = 0;
  let chapter = -1;
  let playRequested = false;
  let autoplayPending = 'IntersectionObserver' in window;
  let inView = !('IntersectionObserver' in window);
  let frame = null;
  let lastFrame = null;
  let mediaRequested = false;
  let mediaBlocked = !video;

  // Foreground: the person (head, hand, phone, sleeve) must stay in front of the left
  // monitor. The silhouette was cut out frame by frame in advance (one 136x200 tile per
  // video frame, see assets/video/studio-foreground.webp), so no canvas read-back is needed
  // and it also works when the page is opened directly from disk.
  const FG_FRAMES = 232;
  const FG_COLS = 12;
  const FG_ROWS = 20;
  const FG_FPS = 24;
  const fg = document.createElement('div');
  fg.className = 'studio-foreground';
  fg.setAttribute('aria-hidden', 'true');
  fg.style.backgroundSize = `${FG_COLS * 100}% ${FG_ROWS * 100}%`;
  stage.appendChild(fg);
  let fgIndex = -2;

  function updateForeground() {
    let time = 0;
    if (video && mediaState() === 'ready' && video.readyState >= 2) time = video.currentTime;
    const index = Math.floor(time * FG_FPS + 0.001);
    if (index === fgIndex) return;
    fgIndex = index;
    if (index < 0 || index >= FG_FRAMES) {
      fg.style.visibility = 'hidden';
      return;
    }
    fg.style.visibility = 'visible';
    const col = index % FG_COLS;
    const row = Math.floor(index / FG_COLS);
    fg.style.backgroundPosition = `${100 * col / (FG_COLS - 1)}% ${100 * row / (FG_ROWS - 1)}%`;
  }

  // Map the rectangular interface onto the photographed inner display corners.
  function alignScreens() {
    film.querySelectorAll('[data-studio-corners]').forEach((screen) => {
      const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = screen.dataset.studioCorners
        .split(' ').map((point) => point.split(',').map(Number));
      const width = screen.offsetWidth;
      const height = screen.offsetHeight;
      if (!width || !height) return;
      const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
      const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
      const determinant = dx1 * dy2 - dx2 * dy1;
      const g = (dx3 * dy2 - dx2 * dy3) / determinant;
      const h = (dx1 * dy3 - dx3 * dy1) / determinant;
      const matrix = [
        x1 - x0 + g * x1, (y1 - y0 + g * y1) * height / width, 0, g / width,
        (x3 - x0 + h * x3) * width / height, y3 - y0 + h * y3, 0, h / height,
        0, 0, 1, 0,
        x0 * width, y0 * height, 0, 1,
      ];
      screen.style.transform = `matrix3d(${matrix.join(',')})`;
      screen.classList.add('is-calibrated');
    });
  }

  function formatTime(seconds) {
    return `0:${String(Math.floor(seconds)).padStart(2, '0')}`;
  }

  function draw() {
    const nextChapter = chapters.findLastIndex((start) => position >= start);
    if (nextChapter !== chapter) {
      chapter = nextChapter;
      film.dataset.studioCurrent = chapter;
      panels.forEach((panel) => {
        panel.hidden = Number(panel.dataset.studioChapter) !== chapter;
      });
      jumps.forEach((button) => {
        if (Number(button.dataset.studioJump) === chapter) {
          button.setAttribute('aria-current', 'step');
        } else {
          button.removeAttribute('aria-current');
        }
      });
    }

    const timeLabel = `${formatTime(position)} / ${formatTime(duration)}`;
    const sliderPosition = Math.round(position * 10) / 10;
    if (timeline.valueAsNumber !== sliderPosition) timeline.valueAsNumber = sliderPosition;
    if (clock.textContent !== timeLabel) clock.textContent = timeLabel;
    const spokenTime = `${Math.floor(position)} von ${duration} Sekunden, Kapitel ${chapter + 1} von ${chapters.length}`;
    if (timeline.getAttribute('aria-valuetext') !== spokenTime) {
      timeline.setAttribute('aria-valuetext', spokenTime);
    }
    progress.style.setProperty('--studio-progress', `${100 * position / duration}%`);
    const fade = Math.min(1, Math.max(0, 1 - (reviewStart - position) / reviewFadeDuration));
    const reviewOpacity = motion.matches ? Number(position >= reviewStart) : fade * fade * (3 - 2 * fade);
    stage.style.setProperty('--studio-review-opacity', reviewOpacity);
    updateForeground();
  }

  function mediaState() {
    if (motion.matches) return 'static';
    if (mediaBlocked) return 'unavailable';
    return mediaRequested && video.readyState >= 2 ? 'ready' : 'idle';
  }

  function isRunning() {
    return playRequested && inView && !document.hidden;
  }

  function syncVideo(seek = false) {
    film.dataset.studioMedia = mediaState();
    if (!video) return;

    if (!mediaRequested || motion.matches || mediaBlocked) {
      if (!video.paused) video.pause();
      return;
    }

    const knownDuration = Number.isFinite(video.duration) && video.duration > 0;
    let atLastFrame = position >= reviewStart;
    if (knownDuration) {
      const rate = Math.max(0.5, video.duration / reviewStart);
      const lastPosition = Math.max(0, video.duration - 0.02);
      const target = Math.min(lastPosition, position * rate);
      atLastFrame ||= target >= lastPosition;
      if (video.playbackRate !== rate) video.playbackRate = rate;
      const difference = Math.abs(video.currentTime - target);
      if ((seek || !video.seeking) && difference > (seek || atLastFrame ? 0.02 : 0.25)) {
        video.currentTime = target;
      }
    }

    if (!isRunning() || atLastFrame) {
      if (!video.paused) video.pause();
    } else if (video.paused) {
      video.play().catch((error) => {
        // A visibility change or seek can interrupt a pending play request.
        if (error.name === 'AbortError') return;
        mediaBlocked = true;
        syncVideo();
      });
    }
    updateForeground();
  }

  function tick(now) {
    frame = null;
    if (!isRunning()) {
      refresh();
      return;
    }

    if (lastFrame !== null) position = Math.min(duration, position + (now - lastFrame) / 1000);
    lastFrame = now;
    if (position === duration) playRequested = false;
    draw();
    refresh();
  }

  function refresh(seek = false) {
    const running = isRunning();
    const label = playRequested ? 'Pausieren' : position === duration ? 'Erneut abspielen' : 'Abspielen';
    const labelNode = play.querySelector('[data-studio-play-label]') || play;
    if (labelNode.textContent !== label) labelNode.textContent = label;
    film.dataset.studioPlaying = String(running);

    syncVideo(seek);
    if (running) {
      if (frame === null) frame = requestAnimationFrame(tick);
    } else {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      lastFrame = null;
    }
  }

  function seekTo(time) {
    autoplayPending = false;
    position = Math.min(duration, Math.max(0, time));
    if (position === duration) playRequested = false;
    lastFrame = null;
    draw();
    refresh(true);
  }

  function start(time = position) {
    if (!inView) stage.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    if (!motion.matches && video && !video.error) {
      mediaRequested = true;
      mediaBlocked = false;
    }
    playRequested = true;
    seekTo(time < duration ? time : 0);
  }

  function syncVisibility() {
    if (autoplayPending && inView && !document.hidden && !motion.matches) {
      start();
    } else {
      refresh(true);
    }
  }

  timeline.min = '0';
  timeline.max = String(duration);
  timeline.step = '0.1';
  timeline.addEventListener('input', () => seekTo(timeline.valueAsNumber));
  play.addEventListener('click', () => {
    if (playRequested) {
      playRequested = false;
      refresh(true);
    } else {
      start();
    }
  });
  restart.addEventListener('click', () => start(0));
  jumps.forEach((button) => {
    const index = Number(button.dataset.studioJump);
    if (!Number.isInteger(index) || index < 0 || index >= chapters.length) return;
    button.addEventListener('click', () => seekTo(chapters[index]));
    button.disabled = false;
  });

  if (video) {
    video.muted = true;
    video.addEventListener('loadedmetadata', () => syncVideo(true));
    video.addEventListener('loadeddata', () => { syncVideo(true); updateForeground(); });
    video.addEventListener('seeked', updateForeground);
    video.addEventListener('timeupdate', updateForeground);
    video.addEventListener('error', () => {
      mediaBlocked = true;
      syncVideo();
    });
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.25;
      syncVisibility();
    }, { threshold: 0.25 });
    observer.observe(stage);
  }
  document.addEventListener('visibilitychange', syncVisibility);
  motion.addEventListener('change', () => {
    if (motion.matches) playRequested = false;
    draw();
    syncVisibility();
  });

  alignScreens();
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(alignScreens);
    observer.observe(stage);
  } else {
    window.addEventListener('resize', alignScreens);
  }

  draw();
  refresh();
  film.querySelectorAll('[data-studio-controls]').forEach((controls) => { controls.hidden = false; });
})();
