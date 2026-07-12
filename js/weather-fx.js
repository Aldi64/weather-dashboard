// weather-fx.js

let canvas, ctx;
let width, height, dpr;
let particles = [];
let category = 'clear-day';
let animationId = null;
let lastFrameTime = 0;

let nextFlashAt = 0;
let flashOpacity = 0;

export function initWeatherFX() {
  canvas = document.getElementById('weather-fx');
  ctx = canvas.getContext('2d');

  resize();
  window.addEventListener('resize', resize);

  setCategory('clear-day');
  animationId = requestAnimationFrame(loop);
}

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function categoryFor(code, isDay) {
  if (code === 0) return isDay ? 'clear-day' : 'clear-night';
  if ([1, 2, 3].includes(code)) return isDay ? 'cloudy-day' : 'cloudy-night';
  if ([45, 48].includes(code)) return 'fog';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code))
    return 'rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 99].includes(code)) return 'thunderstorm';
  return isDay ? 'cloudy-day' : 'cloudy-night';
}

export function setWeatherEffect(code, isDay, precipitationMm) {
  setCategory(categoryFor(code, Boolean(isDay)), intensityFor(precipitationMm));
}

function intensityFor(mm) {
  if (mm == null) return 1;
  const clamped = Math.min(Math.max(mm, 0), 10);
  return 0.5 + (clamped / 10) * 1.3;
}

function setCategory(next, intensity = 1) {
  category = next;
  particles = buildParticles(category, intensity);
}

// ---------- Particle construction ----------

function buildParticles(cat, intensity = 1) {
  const rand = (min, max) => min + Math.random() * (max - min);

  if (cat === 'rain' || cat === 'thunderstorm') {
    const baseCount = cat === 'thunderstorm' ? 140 : 110;
    const count = Math.round(baseCount * intensity);
    return Array.from({ length: count }, () => ({
      x: rand(0, width),
      y: rand(-height, height),
      len: rand(10, 22),
      speed: rand(7, 13) * intensity,
      drift: rand(-1, -2.5),
      opacity: rand(0.2, 0.5),
    }));
  }

  if (cat === 'snow') {
    const count = Math.round(70 * intensity);
    return Array.from({ length: count }, () => ({
      x: rand(0, width),
      y: rand(-height, height),
      radius: rand(1.5, 3.5),
      speed: rand(0.6, 1.8) * intensity,
      swaySpeed: rand(0.5, 1.5),
      swayAmount: rand(10, 30),
      phase: rand(0, Math.PI * 2),
      opacity: rand(0.4, 0.85),
    }));
  }

  if (cat === 'fog') {
    return Array.from({ length: 5 }, (_, i) => ({
      x: rand(-width * 0.3, width),
      y: (height / 5) * i + rand(-20, 20),
      widthPx: rand(width * 0.6, width * 1.1),
      heightPx: rand(60, 120),
      speed: rand(0.15, 0.4),
      opacity: rand(0.1, 0.22),
    }));
  }

  if (cat === 'cloudy-day' || cat === 'cloudy-night') {
    return Array.from({ length: 7 }, () => ({
      x: rand(0, width),
      y: rand(20, height * 0.55),
      radius: rand(70, 150),
      speed: rand(0.15, 0.4),
      opacity: rand(0.12, 0.24),
    }));
  }

  if (cat === 'clear-night') {
    return Array.from({ length: 90 }, () => ({
      x: rand(0, width),
      y: rand(0, height * 0.7),
      radius: rand(0.5, 1.6),
      phase: rand(0, Math.PI * 2),
      twinkleSpeed: rand(0.8, 2),
    }));
  }

  return Array.from({ length: 35 }, () => ({
    x: rand(0, width),
    y: rand(0, height),
    radius: rand(1.5, 3.5),
    speed: rand(0.15, 0.4),
    driftPhase: rand(0, Math.PI * 2),
    opacity: rand(0.3, 0.65),
  }));
}

// ---------- Frame loop ----------

function loop(time) {
  const dt = lastFrameTime ? (time - lastFrameTime) / 16.6667 : 1;
  lastFrameTime = time;

  ctx.clearRect(0, 0, width, height);
  draw(dt, time);

  animationId = requestAnimationFrame(loop);
}

function draw(dt, time) {
  switch (category) {
    case 'rain':
      return drawRain(dt);
    case 'thunderstorm':
      return drawThunderstorm(dt, time);
    case 'snow':
      return drawSnow(dt, time);
    case 'fog':
      return drawFog(dt);
    case 'cloudy-day':
      return drawClouds(dt, 'rgba(255,255,255,');
    case 'cloudy-night':
      return drawClouds(dt, 'rgba(180,190,220,');
    case 'clear-night':
      return drawStars(time);
    default:
      return drawSunMotes(dt, time);
  }
}

function drawRain(dt) {
  ctx.strokeStyle = 'rgba(180, 200, 230, 0.5)';
  ctx.lineWidth = 1;
  for (const p of particles) {
    ctx.globalAlpha = p.opacity;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.drift, p.y + p.len);
    ctx.stroke();

    p.x += p.drift * dt * 0.4;
    p.y += p.speed * dt * 2.2;
    if (p.y > height) {
      p.y = -p.len;
      p.x = Math.random() * width;
    }
  }
  ctx.globalAlpha = 1;
}

function drawThunderstorm(dt, time) {
  drawRain(dt);

  if (time > nextFlashAt) {
    flashOpacity = 0.35;
    nextFlashAt = time + 3000 + Math.random() * 6000;
  }
  if (flashOpacity > 0) {
    ctx.fillStyle = `rgba(220, 225, 255, ${flashOpacity})`;
    ctx.fillRect(0, 0, width, height);
    flashOpacity *= 0.85;
    if (flashOpacity < 0.01) flashOpacity = 0;
  }
}

function drawSnow(dt, time) {
  ctx.fillStyle = 'white';
  for (const p of particles) {
    const sway = Math.sin(time * 0.001 * p.swaySpeed + p.phase) * p.swayAmount;
    ctx.globalAlpha = p.opacity;
    ctx.beginPath();
    ctx.arc(p.x + sway, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();

    p.y += p.speed * dt;
    if (p.y > height) {
      p.y = -5;
      p.x = Math.random() * width;
    }
  }
  ctx.globalAlpha = 1;
}

function drawFog(dt) {
  for (const band of particles) {
    ctx.fillStyle = `rgba(210, 215, 230, ${band.opacity})`;
    ctx.beginPath();
    ctx.ellipse(
      band.x,
      band.y,
      band.widthPx / 2,
      band.heightPx / 2,
      0,
      0,
      Math.PI * 2,
    );
    ctx.filter = 'blur(12px)';
    ctx.fill();
    ctx.filter = 'none';

    band.x += band.speed * dt;
    if (band.x - band.widthPx / 2 > width) {
      band.x = -band.widthPx / 2;
    }
  }
}

function drawClouds(dt, rgbaPrefix) {
  for (const c of particles) {
    ctx.fillStyle = `${rgbaPrefix}${c.opacity})`;
    ctx.beginPath();
    ctx.filter = 'blur(18px)';
    ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.filter = 'none';

    c.x += c.speed * dt;
    if (c.x - c.radius > width) c.x = -c.radius;
  }
}

function drawStars(time) {
  ctx.fillStyle = 'white';
  for (const s of particles) {
    const twinkle =
      0.4 + 0.6 * Math.abs(Math.sin(time * 0.001 * s.twinkleSpeed + s.phase));
    ctx.globalAlpha = twinkle;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSunMotes(dt, time) {
  for (const m of particles) {
    const driftX = Math.sin(time * 0.0006 + m.driftPhase) * 15;
    ctx.globalAlpha = m.opacity;
    ctx.shadowColor = 'rgba(255, 210, 140, 0.8)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = 'rgba(255, 230, 180, 1)';
    ctx.beginPath();
    ctx.arc(m.x + driftX, m.y, m.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    m.y -= m.speed * dt;
    if (m.y < -5) {
      m.y = height + 5;
      m.x = Math.random() * width;
    }
  }
  ctx.globalAlpha = 1;
}
