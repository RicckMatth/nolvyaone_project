/*
 * Nolvya One Next — Galáxia da página inicial (versão 2).
 * Base visual: Galáxias Vivas, do Nolvya One original.
 * Mantém braços espirais e centenas/milhares de pontos luminosos; o motor aqui
 * é propositalmente independente da galáxia de conexões dos documentos.
 *
 * Performance: sprites pré-renderizados, DPR limitado, qualidade adaptativa,
 * 24/30 FPS, pausa fora da tela/aba, desenho estático em reduced motion.
 */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const colors = ['171,147,255', '101,194,255', '233,176,255', '229,235,255', '255,213,161'];
  let surface = null;
  let activeRaf = 0;
  let lastFrame = 0;
  let clock = 0;
  let sprites = [];

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const lowPower = () => window.innerWidth <= 650 || !!navigator.connection?.saveData ||
    (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4;

  function randomSequence(initial) {
    let seed = initial >>> 0;
    return () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function createSprites() {
    sprites = colors.map(rgb => {
      const sprite = document.createElement('canvas');
      sprite.width = sprite.height = 48;
      const brush = sprite.getContext('2d');
      if (!brush) return sprite;
      const gradient = brush.createRadialGradient(24, 24, 0, 24, 24, 24);
      gradient.addColorStop(0, `rgba(${rgb},1)`);
      gradient.addColorStop(.09, `rgba(${rgb},1)`);
      gradient.addColorStop(.20, `rgba(${rgb},.68)`);
      gradient.addColorStop(.46, `rgba(${rgb},.17)`);
      gradient.addColorStop(1, `rgba(${rgb},0)`);
      brush.fillStyle = gradient;
      brush.fillRect(0, 0, 48, 48);
      return sprite;
    });
  }

  function galaxySettings(width, height) {
    // A principal ilumina o lado direito da home, sem concorrer com o título.
    // A segunda cria profundidade no restante do documento.
    const mobile = width <= 650;
    return [
      { x: mobile ? .77 : .75, y: mobile ? 230 : 250,
        radius: Math.min(width * (mobile ? .75 : .54), mobile ? 235 : 445),
        tilt: .64, angle: -.40, spin: 1, arms: 4,
        count: mobile ? 950 : 2850 },
      { x: mobile ? .22 : .22, y: Math.min(height * .71, mobile ? 860 : 970),
        radius: Math.min(width * .25, mobile ? 118 : 235),
        tilt: .61, angle: .56, spin: -.72, arms: 3,
        count: mobile ? 180 : 580 }
    ];
  }

  function rebuild(s) {
    const random = randomSequence(78431);
    const gaussian = () => Math.sqrt(-2 * Math.log(Math.max(random(), 1e-8))) * Math.cos(TAU * random());
    const low = lowPower();
    const quality = navigator.connection?.saveData ? .55 : low ? .78 : 1;
    s.galaxies = galaxySettings(s.width, s.height);
    s.particles = [];
    s.stars = [];

    s.galaxies.forEach((g, index) => {
      for (let i = 0, count = Math.round(g.count * quality); i < count; i++) {
        const core = random() < .22;
        const r = core ? Math.pow(random(), 1.8) * .23 : Math.pow(random(), .69);
        const arm = Math.floor(random() * g.arms);
        const angle = arm * TAU / g.arms + r * 7.6 + gaussian() * (core ? 2.8 : .14 + .19 * r);
        s.particles.push({
          group: index,
          r,
          angle,
          depth: gaussian() * (core ? .045 : .016) * (1 - r * .7),
          size: .55 + Math.pow(random(), 3.5) * 2.2,
          alpha: .48 + random() * .52,
          phase: random() * TAU,
          color: core ? (random() < .65 ? 4 : 3) : (random() < .15 ? 3 : Math.floor(random() * 3)),
          ox: 0, oy: 0, vx: 0, vy: 0
        });
      }
    });

    const stars = low ? 110 : 230;
    for (let i = 0; i < stars; i++) {
      s.stars.push({
        x: random() * s.width, y: random() * s.height,
        size: .35 + Math.pow(random(), 6) * 1.7,
        alpha: .16 + random() * .48,
        phase: random() * TAU
      });
    }
  }

  function fog(ctx, x, y, radius, rgb, alpha, tilt, rotation) {
    if (radius <= 1) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(1, tilt);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    gradient.addColorStop(0, `rgba(${rgb},${alpha})`);
    gradient.addColorStop(.38, `rgba(${rgb},${alpha * .34})`);
    gradient.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();
  }

  function draw(s, dt) {
    if (!s.ctx || s.width <= 0 || s.height <= 0) return;
    const ctx = s.ctx;
    const w = s.width;
    const h = s.height;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    const pointer = s.pointer;
    const xShift = pointer.active ? ((pointer.x / w) - .5) * 10 : 0;
    const yShift = pointer.active ? ((pointer.y / h) - .5) * 7 : 0;

    ctx.globalCompositeOperation = 'lighter';
    for (const star of s.stars) {
      const size = star.size * 6;
      ctx.globalAlpha = star.alpha * (.90 + .1 * Math.sin(clock * .5 + star.phase));
      ctx.drawImage(sprites[3], star.x - size / 2, star.y - size / 2, size, size);
    }

    const transforms = s.galaxies.map(g => {
      const radians = g.angle + Math.sin(clock * .04) * .018;
      return { g, x: g.x * w + xShift, y: g.y + yShift, sin: Math.sin(radians), cos: Math.cos(radians) };
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'screen';
    transforms.forEach(({g, x, y}, index) => {
      const r = g.radius;
      fog(ctx, x, y, r * .94, colors[index === 0 ? 0 : 1], index === 0 ? .11 : .07, g.tilt, g.angle);
      fog(ctx, x, y, r * .28, colors[4], index === 0 ? .18 : .11, g.tilt, g.angle);
    });

    ctx.globalCompositeOperation = 'lighter';
    const step = Math.min(dt * 60, 2);
    const reach = clamp(w * .13, 80, 155);
    for (const p of s.particles) {
      const t = transforms[p.group];
      const g = t.g;
      const a = p.angle + clock * .023 * g.spin / (.65 + p.r * .5);
      const xx = Math.cos(a) * p.r * g.radius;
      const yy = (Math.sin(a) * p.r * g.tilt + p.depth) * g.radius;
      const px = t.x + xx * t.cos - yy * t.sin;
      const py = t.y + xx * t.sin + yy * t.cos;
      if (step > 0) {
        let fx = 0, fy = 0;
        if (pointer.active) {
          const dx = px + p.ox - pointer.x;
          const dy = py + p.oy - pointer.y;
          const distance = Math.hypot(dx, dy);
          if (distance > .1 && distance < reach) {
            const force = Math.pow(1 - distance / reach, 2) * 3.25;
            fx = dx / distance * force;
            fy = dy / distance * force;
          }
        }
        p.vx = (p.vx + (fx - p.ox * .012) * step) * Math.pow(.87, step);
        p.vy = (p.vy + (fy - p.oy * .012) * step) * Math.pow(.87, step);
        p.ox += p.vx * step;
        p.oy += p.vy * step;
      }
      const size = p.size * (p.group === 0 ? 4.3 : 3.35);
      ctx.globalAlpha = p.alpha * (.94 + .06 * Math.sin(clock * .78 + p.phase));
      ctx.drawImage(sprites[p.color], px + p.ox - size / 2, py + p.oy - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function resize(s) {
    if (!s.canvas.isConnected) return;
    const {width, height} = s.canvas.getBoundingClientRect();
    const w = Math.round(width), h = Math.round(height);
    if (w < 1 || h < 1) return;
    if (w === s.width && h === s.height && s.canvas.width > 0) return;
    s.width = w;
    s.height = h;
    const ratio = Math.min(window.devicePixelRatio || 1, lowPower() ? 1.35 : 1.8);
    s.canvas.width = Math.max(1, Math.round(w * ratio));
    s.canvas.height = Math.max(1, Math.round(h * ratio));
    s.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    rebuild(s);
    draw(s, 0);
  }

  function stop() {
    if (activeRaf) cancelAnimationFrame(activeRaf);
    activeRaf = 0;
    lastFrame = 0;
  }

  function shouldAnimate() {
    return surface && surface.canvas.isConnected && !document.hidden && surface.visible && !reduceMotion.matches;
  }

  function tick(timestamp) {
    activeRaf = 0;
    if (!shouldAnimate()) return;
    const fps = lowPower() ? 24 : 30;
    if (!lastFrame || timestamp - lastFrame >= 1000 / fps - .7) {
      const dt = lastFrame ? clamp((timestamp - lastFrame) / 1000, 0, .050) : 0;
      lastFrame = timestamp;
      clock += dt;
      draw(surface, dt);
    }
    activeRaf = requestAnimationFrame(tick);
  }

  function wake() {
    stop();
    if (!surface) return;
    if (shouldAnimate()) activeRaf = requestAnimationFrame(tick);
    else if (surface.canvas.isConnected && !document.hidden) draw(surface, 0);
  }

  function unmount() {
    stop();
    if (surface) {
      surface.resizeObserver?.disconnect();
      surface.intersectionObserver?.disconnect();
      surface.root.removeEventListener('pointermove', surface.trackPointer);
      surface.root.removeEventListener('pointerleave', surface.leavePointer);
    }
    surface = null;
  }

  function refresh() {
    const canvas = document.querySelector('#homeNebula');
    if (surface?.canvas === canvas) return;
    unmount();
    if (!canvas) return;
    const ctx = canvas.getContext('2d', {alpha: true});
    if (!ctx) return;
    if (!sprites.length) createSprites();
    const root = canvas.closest('.home-shell');
    const s = {
      canvas, ctx, root,
      width: 0, height: 0,
      pointer: {x: -10000, y: -10000, active: false},
      particles: [], stars: [], galaxies: [], visible: true
    };
    s.trackPointer = event => {
      if (event.pointerType === 'touch' || lowPower() || reduceMotion.matches) return;
      const box = canvas.getBoundingClientRect();
      s.pointer = {x: event.clientX - box.left, y: event.clientY - box.top, active: true};
    };
    s.leavePointer = () => {s.pointer.active = false;};
    root.addEventListener('pointermove', s.trackPointer, {passive: true});
    root.addEventListener('pointerleave', s.leavePointer, {passive: true});
    surface = s;
    if ('ResizeObserver' in window) {
      s.resizeObserver = new ResizeObserver(() => {resize(s); wake();});
      s.resizeObserver.observe(root);
    } else {
      resize(s);
    }
    if ('IntersectionObserver' in window) {
      s.intersectionObserver = new IntersectionObserver(entries => {
        s.visible = entries[0]?.isIntersecting ?? true;
        wake();
      }, {threshold: 0});
      s.intersectionObserver.observe(canvas);
    }
    resize(s);
    wake();
  }

  document.addEventListener('visibilitychange', wake);
  window.addEventListener('resize', () => {if (surface) {resize(surface); wake();}}, {passive: true});
  if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', wake);
  else reduceMotion.addListener?.(wake);
  window.NolvyaHomeGalaxy = {refresh};
})();


