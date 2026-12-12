(() => {
  const canvas = document.getElementById("fight-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const punchWords = ["POW!", "BAM!", "WHAM!", "BOOM!"];
  const chapters = [
    {
      title: "Education",
      icon: "🎓",
      text: "I'm studying Information Technology at ADA University. 2nd year."
    },
    {
      title: "Volunteering",
      icon: "🗣️",
      text: "I volunteered at the university's Language Olympiad."
    },
    {
      title: "Work",
      icon: "🧭",
      text: "I worked as a tour guide at a travel company."
    },
    {
      title: "Projects",
      icon: "💻",
      text: "My projects include Logic Gates, Hour of Code, and the Line-Following Robot."
    },
    {
      title: "Boxing & Games",
      icon: "🥊",
      text: "In my free time, I train in boxing. It teaches me discipline, patience, and never giving up. I'm also into video games. They're fun to play, and they make me curious about how games are actually built."
    }
  ];

  const state = {
    punches: 0,
    chapter: 0,
    leftPunch: true,
    leftGlove: 0,
    rightGlove: 0,
    bagAngle: 0,
    bagVelocity: 0,
    shake: 0,
    lights: 0,
    finale: false,
    muted: true,
    dust: [],
    impacts: [],
    confetti: [],
    sparks: [],
    beltDrop: 0
  };

  let width = 960;
  let height = 540;
  let dpr = 1;
  let audioContext = null;
  let lastTime = performance.now();

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createDust() {
    state.dust = [];
    for (let i = 0; i < 45; i++) {
      state.dust.push({
        x: width * (0.25 + Math.random() * 0.5),
        y: height * (0.08 + Math.random() * 0.62),
        r: 0.5 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.08 + Math.random() * 0.18
      });
    }
  }

  function playPunchSound() {
    if (state.muted) return;
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(95, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(42, audioContext.currentTime + 0.08);
    gain.gain.setValueAtTime(0.12, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.09);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.1);
  }

  function punch() {
    if (state.finale) return;
    state.punches++;
    state.leftPunch = !state.leftPunch;
    if (state.leftPunch) state.leftGlove = 1;
    else state.rightGlove = 1;
    state.bagVelocity += state.leftPunch ? -0.09 : 0.09;
    state.shake = 5;

    const bagX = width * 0.5;
    const bagY = height * 0.42;
    const word = punchWords[Math.floor(Math.random() * punchWords.length)];
    state.impacts.push({
      x: bagX + (state.leftPunch ? -38 : 38),
      y: bagY - 20,
      word,
      life: 1
    });
    for (let i = 0; i < 14; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 110;
      state.sparks.push({
        x: bagX,
        y: bagY - 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.7 + Math.random() * 0.5
      });
    }
    playPunchSound();
    updateProgress();

    if (state.punches % 3 === 0 && state.chapter < 5) unlockChapter();
  }

  function updateProgress() {
    document.querySelector(".progress-fill").style.width = `${Math.min(state.punches / 15, 1) * 100}%`;
    document.querySelector(".progress-label").textContent = `Chapter ${Math.min(state.chapter + 1, 5)} / 5`;
    document.querySelector(".progress-track").setAttribute("aria-valuenow", String(state.punches));
  }

  function unlockChapter() {
    state.chapter++;
    const card = document.querySelector(`[data-chapter="${state.chapter}"]`);
    if (!card) return;
    card.classList.remove("hidden");
    card.classList.add("unlocking");
    document.querySelector(".progress-label").textContent = `Chapter ${state.chapter} / 5`;
    document.querySelector(".chapter-toast").textContent = `Chapter ${state.chapter} unlocked`;
    document.querySelector(".chapter-toast").classList.add("show");
    setTimeout(() => document.querySelector(".chapter-toast").classList.remove("show"), 1800);
    setTimeout(() => card.classList.remove("unlocking"), 1400);

    if (state.chapter === 5) {
      setTimeout(startFinale, reducedMotion ? 300 : 1700);
    }
  }

  function startFinale() {
    state.finale = true;
    state.lights = 1;
    state.beltDrop = 0.01;
    document.querySelector(".finale").classList.add("show");
    state.confetti = [];
    for (let i = 0; i < (reducedMotion ? 20 : 90); i++) {
      state.confetti.push({
        x: Math.random() * width,
        y: -20 - Math.random() * height,
        vx: -25 + Math.random() * 50,
        vy: 50 + Math.random() * 110,
        rotation: Math.random() * Math.PI,
        spin: -4 + Math.random() * 8,
        color: ["#D4AF37", "#2563EB", "#FFFFFF", "#B91C1C"][i % 4]
      });
    }
  }

  function restart() {
    state.punches = 0;
    state.chapter = 0;
    state.leftPunch = false;
    state.rightGlove = 0;
    state.leftGlove = 0;
    state.finale = false;
    state.lights = 0;
    state.beltDrop = 0;
    state.impacts = [];
    state.sparks = [];
    state.confetti = [];
    document.querySelectorAll(".story-card").forEach((card) => {
      card.classList.add("hidden");
      card.classList.remove("unlocking");
    });
    document.querySelector(".finale").classList.remove("show");
    updateProgress();
  }

  function skipToFinale() {
    document.querySelectorAll(".story-card").forEach((card, index) => {
      card.classList.remove("hidden");
      card.classList.toggle("unlocking", !reducedMotion);
      setTimeout(() => card.classList.remove("unlocking"), 1400);
    });
    state.punches = 15;
    state.chapter = 5;
    updateProgress();
    startFinale();
  }

  function openCard(card) {
    const index = Number(card.dataset.chapter) - 1;
    const chapter = chapters[index];
    document.querySelector(".modal-icon").textContent = chapter.icon;
    document.querySelector(".modal-title").textContent = chapter.title;
    document.querySelector(".modal-text").textContent = chapter.text;
    const projectLink = document.querySelector(".modal-project-link");
    projectLink.hidden = index !== 3;
    document.querySelector(".card-modal").classList.add("open");
  }

  function closeCard() {
    document.querySelector(".card-modal").classList.remove("open");
  }

  function roundedRect(context, x, y, w, h, r) {
    context.beginPath();
    context.roundRect(x, y, w, h, r);
  }

  function drawGym(time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    const lightLevel = state.lights;
    gradient.addColorStop(0, lightLevel ? "#252A32" : "#111419");
    gradient.addColorStop(0.65, lightLevel ? "#171B22" : "#090B0E");
    gradient.addColorStop(1, "#07080A");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.globalAlpha = state.lights ? 0.62 : 0.32;
    const cone = ctx.createLinearGradient(width * 0.5, 0, width * 0.5, height);
    cone.addColorStop(0, "rgba(255,248,220,0.42)");
    cone.addColorStop(0.55, "rgba(255,248,220,0.10)");
    cone.addColorStop(1, "rgba(255,248,220,0)");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(width * 0.5 - 24, 0);
    ctx.lineTo(width * 0.5 + 24, 0);
    ctx.lineTo(width * 0.68, height * 0.78);
    ctx.lineTo(width * 0.32, height * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "rgba(0,0,0,0.42)";
    ctx.fillRect(0, height * 0.78, width, height * 0.22);
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.scale(1, -0.24);
    ctx.fillStyle = "#A8A8A8";
    ctx.fillRect(width * 0.43, -height * 5.1, width * 0.14, height * 0.18);
    ctx.restore();

    ctx.fillStyle = "rgba(255,255,255,0.028)";
    for (let x = 0; x < width; x += 48) ctx.fillRect(x, height * 0.78, 1, height * 0.22);

    for (const particle of state.dust) {
      particle.phase += particle.speed * 0.016;
      const x = particle.x + Math.sin(particle.phase) * 8;
      const y = particle.y + Math.cos(particle.phase * 0.7) * 5;
      ctx.globalAlpha = state.lights ? 0.22 : 0.12;
      ctx.fillStyle = "#FFF3C4";
      ctx.beginPath();
      ctx.arc(x, y, particle.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawChain(bagX, bagTop) {
    ctx.strokeStyle = "#C7A52A";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(bagX - 16, 0);
    ctx.quadraticCurveTo(bagX - 8, bagTop * 0.35, bagX, bagTop);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bagX + 16, 0);
    ctx.quadraticCurveTo(bagX + 8, bagTop * 0.35, bagX, bagTop);
    ctx.stroke();
  }

  function drawBag() {
    const anchorX = width * 0.5;
    const anchorY = height * 0.16;
    const bagWidth = Math.min(210, width * 0.22);
    const bagHeight = Math.min(270, height * 0.5);
    const pendulumX = Math.sin(state.bagAngle) * 42;
    const bagX = anchorX + pendulumX;
    const bagTop = anchorY + Math.abs(pendulumX) * 0.15;
    const bagY = bagTop + bagHeight;

    drawChain(bagX, bagTop);
    ctx.save();
    ctx.translate(bagX, bagTop);
    ctx.rotate(state.bagAngle * 0.45);

    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.beginPath();
    ctx.ellipse(0, bagHeight + 28, bagWidth * 0.72, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    const bagGradient = ctx.createLinearGradient(-bagWidth / 2, 0, bagWidth / 2, bagHeight);
    bagGradient.addColorStop(0, "#861D25");
    bagGradient.addColorStop(0.18, "#C73A43");
    bagGradient.addColorStop(0.5, "#9F2630");
    bagGradient.addColorStop(0.78, "#67141B");
    bagGradient.addColorStop(1, "#3D0A10");
    ctx.fillStyle = bagGradient;
    rounded(ctx, -bagWidth / 2, 0, bagWidth, bagHeight, bagWidth * 0.18);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.13)";
    ctx.beginPath();
    ctx.ellipse(-bagWidth * 0.25, bagHeight * 0.42, bagWidth * 0.12, bagHeight * 0.34, -0.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,210,210,0.48)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(-bagWidth * 0.38, 18);
    ctx.lineTo(-bagWidth * 0.38, bagHeight - 18);
    ctx.moveTo(bagWidth * 0.38, 18);
    ctx.lineTo(bagWidth * 0.38, bagHeight - 18);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "rgba(45,0,5,0.28)";
    rounded(ctx, -bagWidth * 0.28, bagHeight - 32, bagWidth * 0.56, 6, 3);
    ctx.fill();
    ctx.restore();
  }

  function rounded(context, x, y, w, h, r) {
    context.beginPath();
    context.roundRect(x, y, w, h, r);
  }

  function drawGloves(time) {
    const bob = reducedMotion ? 0 : Math.sin(time * 0.0022) * 5;
    const leftX = width * 0.38;
    const rightX = width * 0.62;
    const baseY = height * 0.88 + bob;
    drawGlove(leftX - state.leftGlove * 82, baseY - state.leftGlove * 170, -0.32, state.leftGlove);
    drawGlove(rightX + state.rightGlove * 82, baseY - state.rightGlove * 170, 0.32, state.rightGlove);
  }

  function drawGlove(x, y, rotation, extension) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    const gradient = ctx.createRadialGradient(-18, -18, 6, 0, 0, 62);
    gradient.addColorStop(0, "#F04A54");
    gradient.addColorStop(0.45, "#C82732");
    gradient.addColorStop(1, "#6E1018");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(0, 0, 58, 72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath();
    ctx.ellipse(-18, -25, 18, 22, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#79151E";
    ctx.beginPath();
    ctx.moveTo(-40, 45);
    ctx.quadraticCurveTo(-28, 94, 38, 105);
    ctx.lineTo(58, 74);
    ctx.quadraticCurveTo(22, 58, 40, 22);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawImpacts(dt) {
    for (let i = state.impacts.length - 1; i >= 0; i--) {
      const impact = state.impacts[i];
      impact.life -= dt * 1.45;
      ctx.save();
      ctx.globalAlpha = Math.max(0, impact.life);
      ctx.fillStyle = "#FFF4C2";
      ctx.strokeStyle = "#D4AF37";
      ctx.lineWidth = 2;
      ctx.font = `900 ${26 + (1 - impact.life) * 10}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.shadowColor = "#D4AF37";
      ctx.shadowBlur = 12;
      ctx.strokeText(impact.word, impact.x, impact.y - (1 - impact.life) * 28);
      ctx.fillText(impact.word, impact.x, impact.y - (1 - impact.life) * 28);
      ctx.restore();
      if (impact.life <= 0) state.impacts.splice(i, 1);
    }

    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const spark = state.sparks[i];
      spark.life -= dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vy += 170 * dt;
      ctx.globalAlpha = Math.max(0, spark.life);
      ctx.strokeStyle = i % 2 ? "#FFFFFF" : "#D4AF37";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(spark.x, spark.y);
      ctx.lineTo(spark.x - spark.vx * 0.04, spark.y - spark.vy * 0.04);
      ctx.stroke();
      if (spark.life <= 0) state.sparks.splice(i, 1);
    }
    ctx.globalAlpha = 1;
  }

  function drawBelt() {
    if (!state.beltDrop) return;
    const progress = Math.min(1, state.beltDrop);
    const y = -180 + progress * (height * 0.18 + 180);
    ctx.save();
    ctx.translate(width * 0.5, y);
    ctx.fillStyle = "#D4AF37";
    rounded(ctx, -145, 0, 290, 58, 8);
    ctx.fill();
    ctx.strokeStyle = "#FFF1A8";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#FFF";
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(48, -20);
    ctx.lineTo(58, 12);
    ctx.lineTo(35, 58);
    ctx.lineTo(0, 38);
    ctx.lineTo(-35, 58);
    ctx.lineTo(-58, 12);
    ctx.lineTo(-48, -20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#D4AF37";
    ctx.beginPath();
    ctx.arc(0, 12, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111827";
    ctx.font = "900 24px Inter";
    ctx.textAlign = "center";
    ctx.fillText("★", 0, 21);
    ctx.restore();
  }

  function drawConfetti(dt) {
    for (const piece of state.confetti) {
      piece.x += piece.vx * dt;
      piece.y += piece.vy * dt;
      piece.rotation += piece.spin * dt;
      if (piece.y > height + 20) piece.y = -20;
      ctx.save();
      ctx.translate(piece.x, piece.y);
      ctx.rotate(piece.rotation);
      ctx.fillStyle = piece.color;
      ctx.fillRect(-4, -7, 8, 14);
      ctx.restore();
    }
  }

  function update(dt, time) {
    const stiffness = reducedMotion ? 18 : 34;
    const damping = reducedMotion ? 8 : 5;
    state.bagVelocity += -state.bagAngle * stiffness * dt;
    state.bagVelocity *= Math.exp(-damping * dt);
    state.bagAngle += state.bagVelocity * dt;
    state.shake = Math.max(0, state.shake - 18 * dt);
    state.leftGlove = Math.max(0, state.leftGlove - dt * 3.4);
    state.rightGlove = Math.max(0, state.rightGlove - dt * 3.4);
    if (state.beltDrop && state.beltDrop < 1) state.beltDrop = Math.min(1, state.beltDrop + dt * 0.7);
  }

  function render(dt, time) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    drawGym(time);
    drawBag();
    drawGloves(time);
    drawImpacts(dt);
    drawBelt();
    drawConfetti(dt);
    ctx.restore();
  }

  function loop(time) {
    const dt = Math.min((time - lastTime) / 1000, 0.034);
    lastTime = time;
    update(dt, time);
    render(dt, time);
    requestAnimationFrame(loop);
  }

  document.querySelector(".arena-canvas-wrap").addEventListener("pointerdown", (event) => {
    if (!event.target.closest(".story-card")) punch();
  });
  window.addEventListener("keydown", (event) => {
    if (event.code === "Space") {
      event.preventDefault();
      if (!event.repeat) punch();
    }
  });
  document.querySelector(".restart-button").addEventListener("click", restart);
  document.querySelector(".skip-button").addEventListener("click", skipToFinale);
  document.querySelector(".sound-toggle").addEventListener("click", (event) => {
    state.muted = !state.muted;
    event.currentTarget.textContent = state.muted ? "Sound: Off" : "Sound: On";
    event.currentTarget.setAttribute("aria-pressed", String(!state.muted));
  });
  document.querySelector(".modal-close").addEventListener("click", closeCard);
  document.querySelector(".card-modal").addEventListener("click", (event) => {
    if (event.target.classList.contains("card-modal")) closeCard();
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeCard();
  });

  document.querySelectorAll(".story-card").forEach((card) => {
    card.addEventListener("click", () => openCard(card));
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openCard(card);
      }
    });
    card.addEventListener("mousemove", (event) => {
      if (reducedMotion) return;
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.setProperty("--tilt-x", `${-y * 10}deg`);
      card.style.setProperty("--tilt-y", `${x * 10}deg`);
    });
    card.addEventListener("mouseleave", () => {
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
    });
  });

  window.addEventListener("resize", () => {
    resizeCanvas();
    createDust();
  });

  resizeCanvas();
  createDust();
  updateProgress();
  requestAnimationFrame(loop);
})();
