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
    ripples: [],
    gloveTargets: { left: null, right: null },
    bagWobble: 0,
    lastHitTime: 0,
    beltDrop: 0,
    finaleTime: 0,
    beltDropVelocity: 0,
    flash: 0,
    shockwave: 0,
    shine: 0,
    bagSquashX: 0,
    bagSquashY: 0,
    hitPoint: null,
    chainJitter: 0,
    modalIndex: 0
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
    const now = audioContext.currentTime;
    const bufferSize = audioContext.sampleRate * 0.12;
    const noiseBuffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
    const noise = audioContext.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = audioContext.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 520 + Math.random() * 180;
    const noiseGain = audioContext.createGain();
    noiseGain.gain.setValueAtTime(0.18, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    noise.connect(filter); filter.connect(noiseGain); noiseGain.connect(audioContext.destination);
    noise.start(now);

    const thump = audioContext.createOscillator();
    const thumpGain = audioContext.createGain();
    thump.type = "sine";
    thump.frequency.setValueAtTime(72 + Math.random() * 18, now);
    thump.frequency.exponentialRampToValueAtTime(38, now + 0.09);
    thumpGain.gain.setValueAtTime(0.34, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    thump.connect(thumpGain); thumpGain.connect(audioContext.destination);
    thump.start(now);
    thump.stop(now + 0.13);

    const chain = audioContext.createOscillator();
    const chainGain = audioContext.createGain();
    chain.type = "square";
    chain.frequency.setValueAtTime(900 + Math.random() * 300, now);
    chainGain.gain.setValueAtTime(0.018, now);
    chainGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    chain.connect(chainGain); chainGain.connect(audioContext.destination);
    chain.start(now);
    chain.stop(now + 0.06);
  }

  function getBagGeometry() {
    const anchorX = width * 0.5;
    const anchorY = height * 0.16;
    const bagWidth = Math.min(150, width * 0.16);
    const bagHeight = bagWidth * 2.5;
    const pendulumX = Math.sin(state.bagAngle) * 118;
    const bagX = anchorX + pendulumX;
    const bagTop = anchorY + Math.sin(state.bagWobble) * 3;
    return { anchorX, anchorY, bagWidth, bagHeight, bagX, bagTop };
  }

  function punch(targetX, targetY) {
    if (state.finale) return;
    const bag = getBagGeometry();
    let hitX = bag.bagX;
    let hitY = bag.bagTop + bag.bagHeight * 0.52;
    if (Number.isFinite(targetX) && Number.isFinite(targetY)) {
      const angle = state.bagAngle * 0.45;
      const dx = targetX - bag.bagX;
      const dy = targetY - bag.bagTop;
      const localX = Math.cos(angle) * dx + Math.sin(angle) * dy;
      const localY = -Math.sin(angle) * dx + Math.cos(angle) * dy;
      if (Math.abs(localX) <= bag.bagWidth * 0.5 && localY >= 0 && localY <= bag.bagHeight) {
        hitX = targetX;
        hitY = targetY;
      }
    }

    state.punches++;
    state.leftPunch = !state.leftPunch;
    if (state.leftPunch) {
      state.leftGlove = 1;
      state.gloveTargets.left = { x: hitX, y: hitY };
    } else {
      state.rightGlove = 1;
      state.gloveTargets.right = { x: hitX, y: hitY };
    }

    const side = (hitX - bag.bagX) / (bag.bagWidth * 0.5);
    const hitHeight = (hitY - bag.bagTop) / bag.bagHeight;
    const now = performance.now();
    const rapid = now - state.lastHitTime < 350 ? 0.018 : 0;
    state.lastHitTime = now;
    const direction = side < 0 ? 1 : -1;
    state.bagVelocity += direction * (0.12 + Math.abs(side) * 0.1 + rapid);
    state.bagWobble += (hitHeight > 0.62 ? 1 : 0.55) * (side < 0 ? 1 : -1);
    state.hitPoint = { x: hitX, y: hitY };
    state.bagSquashX = -side * 0.12;
    state.bagSquashY = hitHeight > 0.62 ? 0.06 : -0.04;
    state.chainJitter = 1;
    state.shake = 5;

    const word = punchWords[Math.floor(Math.random() * punchWords.length)];
    state.impacts.push({
      x: hitX,
      y: hitY,
      word,
      life: 1
    });
    state.ripples.push({ x: hitX, y: hitY, life: 1 });
    for (let i = 0; i < 14; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 110;
      state.sparks.push({
        x: hitX,
        y: hitY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.7 + Math.random() * 0.5,
        dust: i % 3 === 0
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
    state.finaleTime = 0;
    state.lights = 1;
    state.beltDrop = 0;
    state.shockwave = 0;
    state.shine = 0;
    state.flash = 0;
    state.confetti = [];
    for (let i = 0; i < (reducedMotion ? 20 : 90); i++) {
      state.confetti.push({
        x: Math.random() * width,
        y: -20 - Math.random() * height,
        vx: -25 + Math.random() * 50,
        vy: 50 + Math.random() * 110,
        rotation: Math.random() * Math.PI,
        spin: -4 + Math.random() * 8,
        color: ["#D4AF37", "#159455", "#FFFFFF", "#35C675"][i % 4]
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
    state.ripples = [];
    state.gloveTargets = { left: null, right: null };
    state.bagWobble = 0;
    state.bagAngle = 0;
    state.bagVelocity = 0;
    state.confetti = [];
    state.finaleTime = 0;
    state.beltDropVelocity = 0;
    state.shockwave = 0;
    state.flash = 0;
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
    state.modalIndex = index;
    showModalCard(index, "open");
  }

  function showModalCard(index, direction) {
    if (index < 0) index = 4;
    if (index >= 5) index = 0;
    const wallCard = document.querySelector(`[data-chapter="${index + 1}"]`);
    if (wallCard && wallCard.classList.contains("hidden")) return;
    state.modalIndex = index;
    const chapter = chapters[index];
    const modalCard = document.querySelector(".modal-card");
    if (direction !== "open" && !reducedMotion) {
      modalCard.classList.remove("slide-left", "slide-right");
      modalCard.classList.add(direction === "next" ? "slide-left" : "slide-right");
      setTimeout(() => {
        modalCard.classList.remove("slide-left", "slide-right");
      }, 380);
    }
    document.querySelector(".modal-icon").textContent = chapter.icon;
    document.querySelector(".modal-title").textContent = chapter.title;
    document.querySelector(".modal-text").textContent = chapter.text;
    const projectLink = document.querySelector(".modal-project-link");
    projectLink.hidden = index !== 3;
    const dots = document.querySelector(".modal-dots");
    dots.innerHTML = chapters.map((_, dotIndex) => `<span class="${dotIndex === index ? "active" : ""}" aria-label="Chapter ${dotIndex + 1}"></span>`).join("");
    document.querySelectorAll(".modal-dots span").forEach((dot, dotIndex) => {
      dot.classList.toggle("active", dotIndex === index);
    });
    document.querySelector(".card-modal").classList.add("open");
  }

  function closeCard() {
    if (reducedMotion) document.querySelector(".card-modal").classList.remove("open");
    else {
      document.querySelector(".card-modal").classList.add("closing");
      setTimeout(() => {
        document.querySelector(".card-modal").classList.remove("open", "closing");
      }, 260);
    }
  }

  function roundedRect(context, x, y, w, h, r) {
    context.beginPath();
    context.roundRect(x, y, w, h, r);
  }

  function drawGym(time) {
    const lightLevel = state.lights;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = lightLevel ? "#2A1E1A" : "#1D1715";
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "#321F1A";
    ctx.fillRect(0, 0, width, height * 0.70);
    ctx.fillStyle = "#4A3027";
    for (let y = 16; y < height * 0.70; y += 28) {
      for (let x = (Math.floor(y / 28) % 2) * 24; x < width; x += 48) {
        ctx.fillRect(x, y, 46, 4);
        ctx.fillRect(x + 46, y + 4, 2, 24);
      }
    }
    ctx.fillStyle = "#241714";
    ctx.fillRect(0, height * 0.68, width, height * 0.32);
    ctx.fillStyle = "#4B362A";
    for (let y = height * 0.68; y < height; y += 22) ctx.fillRect(0, y, width, 3);

    ctx.fillStyle = "#17151A";
    ctx.fillRect(0, 0, width, 30);
    ctx.fillStyle = "#5A3B2A";
    for (let x = 0; x < width; x += 120) ctx.fillRect(x, 30, 8, height * 0.42);

    const windowY = height * 0.12;
    const windowH = height * 0.32;
    const windowW = width * 0.19;
    for (let i = 0; i < 3; i++) {
      const wx = width * (0.31 + i * 0.21);
      ctx.fillStyle = "#151922";
      ctx.fillRect(wx - 8, windowY - 8, windowW + 16, windowH + 16);
      ctx.fillStyle = "#71839A";
      ctx.fillRect(wx, windowY, windowW, windowH);
      ctx.fillStyle = "#56697F";
      ctx.fillRect(wx + 8, windowY + 8, windowW - 16, windowH - 16);
      ctx.fillStyle = "#2E3B4D";
      for (let j = 0; j < 7; j++) ctx.fillRect(wx + 12 + (j * 19) % (windowW - 24), windowY + windowH - 48 - (j % 3) * 12, 10, 38);
      ctx.fillStyle = "#C7B983";
      for (let j = 0; j < 5; j++) ctx.fillRect(wx + 18 + j * 28, windowY + 28 + (j % 2) * 18, 3, 3);
      ctx.fillStyle = "#1A1718";
      ctx.fillRect(wx + windowW * 0.48, windowY, 6, windowH);
      ctx.fillRect(wx, windowY + windowH * 0.48, windowW, 6);
    }

    ctx.fillStyle = "#1A1715";
    ctx.fillRect(0, height * 0.50, width, 18);
    ctx.fillStyle = "#5D4A35";
    ctx.fillRect(0, height * 0.50, width, 5);

    ctx.fillStyle = "#15110F";
    ctx.fillRect(width * 0.06, height * 0.18, 4, height * 0.34);
    ctx.fillRect(width * 0.13, height * 0.18, 4, height * 0.34);
    ctx.fillStyle = "#5B3028";
    for (let i = 0; i < 2; i++) {
      const bx = width * (0.065 + i * 0.075);
      ctx.fillStyle = "#C98B35";
      ctx.fillRect(bx - 2, height * 0.19, 4, height * 0.12);
      ctx.fillStyle = i ? "#6F2021" : "#7A2826";
      ctx.beginPath();
      ctx.moveTo(bx - 30, height * 0.31);
      ctx.lineTo(bx + 30, height * 0.31);
      ctx.lineTo(bx + 24, height * 0.52);
      ctx.lineTo(bx - 24, height * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#A26839";
      ctx.fillRect(bx - 24, height * 0.34, 48, 4);
    }

    ctx.fillStyle = "#17191B";
    ctx.fillRect(width * 0.02, height * 0.56, width * 0.15, 10);
    ctx.fillStyle = "#8C6A46";
    ctx.fillRect(width * 0.035, height * 0.58, 8, height * 0.16);
    ctx.fillRect(width * 0.155, height * 0.58, 8, height * 0.16);
    ctx.fillStyle = "#B4A18C";
    ctx.fillRect(width * 0.04, height * 0.62, width * 0.11, 5);
    ctx.fillRect(width * 0.04, height * 0.69, width * 0.11, 5);
    ctx.fillStyle = "#4A4947";
    ctx.fillRect(width * 0.058, height * 0.71, 32, 18);
    ctx.fillStyle = "#9A9A91";
    ctx.fillRect(width * 0.095, height * 0.73, 52, 7);
    ctx.fillStyle = "#721D20";
    ctx.fillRect(width * 0.07, height * 0.78, width * 0.08, 20);
    ctx.fillStyle = "#2A1714";
    ctx.fillRect(width * 0.062, height * 0.81, width * 0.096, 8);

    ctx.fillStyle = "#8D7353";
    ctx.fillRect(width * 0.18, height * 0.25, width * 0.11, height * 0.20);
    ctx.fillStyle = "#BCA786";
    ctx.fillRect(width * 0.185, height * 0.26, width * 0.10, height * 0.18);
    ctx.fillStyle = "#55271F";
    ctx.font = "900 10px monospace";
    ctx.textAlign = "left";
    ctx.fillText("BOXING", width * 0.192, height * 0.32);
    ctx.fillText("CLUB", width * 0.192, height * 0.36);
    ctx.fillStyle = "#B93832";
    ctx.beginPath();
    ctx.arc(width * 0.24, height * 0.40, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#AEB4B6";
    ctx.fillRect(width * 0.13, height * 0.46, 38, 38);
    ctx.fillStyle = "#24282C";
    ctx.beginPath(); ctx.arc(width * 0.13 + 19, height * 0.46 + 19, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#D1C2A2";
    ctx.fillRect(width * 0.13 + 18, height * 0.46 + 8, 2, 12);
    ctx.fillRect(width * 0.13 + 19, height * 0.46 + 19, 8, 2);

    ctx.fillStyle = "#6F281F";
    ctx.fillRect(width * 0.07, height * 0.90, width * 0.10, 8);
    ctx.fillStyle = "#A55B2B";
    ctx.fillRect(width * 0.075, height * 0.91, width * 0.09, 28);

    ctx.fillStyle = "#2A1714";
    ctx.fillRect(width * 0.62, height * 0.55, width * 0.34, height * 0.20);
    ctx.fillStyle = "#822D2B";
    ctx.fillRect(width * 0.64, height * 0.58, width * 0.28, 7);
    ctx.fillStyle = "#31538A";
    ctx.fillRect(width * 0.64, height * 0.65, width * 0.28, 7);
    ctx.fillStyle = "#C4C0A8";
    ctx.fillRect(width * 0.64, height * 0.61, width * 0.28, 5);
    ctx.fillRect(width * 0.64, height * 0.68, width * 0.28, 5);
    ctx.fillStyle = "#B51F24";
    ctx.fillRect(width * 0.625, height * 0.54, 14, height * 0.27);
    ctx.fillRect(width * 0.94, height * 0.54, 14, height * 0.27);
    ctx.fillStyle = "#31538A";
    ctx.fillRect(width * 0.63, height * 0.52, 10, height * 0.34);
    ctx.fillRect(width * 0.94, height * 0.52, 10, height * 0.34);

    ctx.fillStyle = "#536A78";
    ctx.fillRect(width * 0.94, height * 0.78, 38, 58);
    ctx.fillStyle = "#D7DBD8";
    ctx.fillRect(width * 0.944, height * 0.82, 30, 30);
    ctx.fillStyle = "#B51F24";
    ctx.fillRect(width * 0.955, height * 0.86, 18, 5);
    ctx.fillRect(width * 0.961, height * 0.83, 5, 18);
    ctx.fillStyle = "#2E7A73";
    ctx.fillRect(width * 0.82, height * 0.88, 30, 42);
    ctx.fillStyle = "#9BD0C7";
    ctx.fillRect(width * 0.823, height * 0.84, 24, 10);

    ctx.fillStyle = "#D1A85B";
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(width * (0.30 + i * 0.18), 4, 74, 5);
      ctx.fillRect(width * (0.30 + i * 0.18) + 8, 9, 58, 4);
      ctx.fillStyle = "rgba(255,199,92,0.16)";
      ctx.fillRect(width * (0.30 + i * 0.18) - 18, 13, 110, height * 0.30);
      ctx.fillStyle = "#D1A85B";
    }

    ctx.save();
    ctx.globalAlpha = state.lights ? 0.18 : 0.10;
    ctx.fillStyle = "#F7D98A";
    ctx.beginPath();
    ctx.moveTo(width * 0.46, 0);
    ctx.lineTo(width * 0.54, 0);
    ctx.lineTo(width * 0.64, height * 0.76);
    ctx.lineTo(width * 0.36, height * 0.76);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.fillRect(width * 0.40, height * 0.90, width * 0.20, 12);
    ctx.globalAlpha = 0.10;
    ctx.fillStyle = "#A68B72";
    ctx.fillRect(width * 0.43, height * 0.92, width * 0.14, height * 0.08);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = "#9A6D42";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(width * 0.78, height * 0.92);
    ctx.bezierCurveTo(width * 0.84, height * 0.84, width * 0.88, height * 0.98, width * 0.92, height * 0.90);
    ctx.stroke();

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
    const anchorX = width * 0.5;
    const bend = (bagX - anchorX) * 0.28 + Math.sin(state.finaleTime * 40) * state.chainJitter * 3;
    ctx.strokeStyle = "#C7A52A";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(anchorX - 16, 0);
    ctx.quadraticCurveTo(anchorX - 8 + bend, bagTop * 0.48, bagX - 16, bagTop);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(anchorX + 16, 0);
    ctx.quadraticCurveTo(anchorX + 8 + bend, bagTop * 0.48, bagX + 16, bagTop);
    ctx.stroke();
  }

  function drawBag() {
    const bag = getBagGeometry();
    const { bagWidth, bagHeight, bagX, bagTop } = bag;

    drawChain(bagX, bagTop);
    ctx.save();
    ctx.translate(bagX, bagTop);
    ctx.rotate(state.bagAngle * 0.45 + state.bagWobble * 0.025);
    ctx.scale(1 + state.bagSquashX, 1 + state.bagSquashY);

    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.beginPath();
    ctx.ellipse(0, bagHeight + 28, bagWidth * 0.72, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    const bagGradient = ctx.createLinearGradient(-bagWidth / 2, 0, bagWidth / 2, 0);
    bagGradient.addColorStop(0, "#4A0B10");
    bagGradient.addColorStop(0.12, "#861820");
    bagGradient.addColorStop(0.28, "#C83A43");
    bagGradient.addColorStop(0.48, "#A51F29");
    bagGradient.addColorStop(0.72, "#7D141C");
    bagGradient.addColorStop(0.92, "#5A0D13");
    bagGradient.addColorStop(1, "#35070A");
    ctx.fillStyle = bagGradient;
    ctx.beginPath();
    ctx.moveTo(-bagWidth * 0.48, 28);
    ctx.bezierCurveTo(-bagWidth * 0.5, 10, -bagWidth * 0.36, 2, 0, 2);
    ctx.bezierCurveTo(bagWidth * 0.36, 2, bagWidth * 0.5, 10, bagWidth * 0.48, 28);
    ctx.lineTo(bagWidth * 0.44, bagHeight - 24);
    ctx.bezierCurveTo(bagWidth * 0.42, bagHeight - 8, bagWidth * 0.25, bagHeight, 0, bagHeight);
    ctx.bezierCurveTo(-bagWidth * 0.25, bagHeight, -bagWidth * 0.42, bagHeight - 8, -bagWidth * 0.44, bagHeight - 24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#5A1016";
    ctx.beginPath();
    ctx.ellipse(0, 10, bagWidth * 0.44, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#CFB96A";
    ctx.fillRect(-bagWidth * 0.48, 18, bagWidth * 0.96, 5);
    ctx.fillStyle = "#6D1318";
    ctx.fillRect(-bagWidth * 0.42, 23, bagWidth * 0.84, 7);

    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.ellipse(-bagWidth * 0.23, bagHeight * 0.42, bagWidth * 0.09, bagHeight * 0.31, -0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,220,220,0.42)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 7]);
    ctx.beginPath(); ctx.moveTo(-bagWidth * 0.38, 30); ctx.lineTo(-bagWidth * 0.38, bagHeight - 28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bagWidth * 0.38, 30); ctx.lineTo(bagWidth * 0.38, bagHeight - 28); ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = "rgba(70,8,12,0.50)";
    ctx.lineWidth = 2;
    for (let y = 82; y < bagHeight - 30; y += 42) {
      ctx.beginPath();
      ctx.moveTo(-bagWidth * 0.34, y);
      ctx.lineTo(bagWidth * 0.34, y + 3);
      ctx.stroke();
    }

    ctx.fillStyle = "#4A0A10";
    ctx.beginPath();
    ctx.ellipse(0, bagHeight - 10, bagWidth * 0.43, 14, 0, 0, Math.PI * 2);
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
    const leftTarget = state.gloveTargets.left;
    const rightTarget = state.gloveTargets.right;
    const leftProgress = Math.sin(state.leftGlove * Math.PI / 2);
    const rightProgress = Math.sin(state.rightGlove * Math.PI / 2);
    const leftXTarget = leftTarget ? leftTarget.x : leftX - 28;
    const leftYTarget = leftTarget ? leftTarget.y : baseY - 125;
    const rightXTarget = rightTarget ? rightTarget.x : rightX + 28;
    const rightYTarget = rightTarget ? rightTarget.y : baseY - 125;
    drawGlove(
      leftX + (leftXTarget - leftX) * leftProgress,
      baseY + (leftYTarget - baseY) * leftProgress,
      -0.16,
      "left"
    );
    drawGlove(
      rightX + (rightXTarget - rightX) * rightProgress,
      baseY + (rightYTarget - baseY) * rightProgress,
      0.16,
      "right"
    );
  }

  function drawGlove(x, y, rotation, side) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(side === "left" ? -1 : 1, 1);
    const gloveSize = 1;

    const gradient = ctx.createRadialGradient(-24, -34, 8, 0, 0, 76);
    gradient.addColorStop(0, "#FF626B");
    gradient.addColorStop(0.28, "#D92D38");
    gradient.addColorStop(0.72, "#A31622");
    gradient.addColorStop(1, "#651017");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(-48, -34);
    ctx.bezierCurveTo(-48, -66, -18, -82, 18, -78);
    ctx.bezierCurveTo(54, -74, 68, -43, 62, -8);
    ctx.bezierCurveTo(58, 24, 38, 54, 4, 58);
    ctx.bezierCurveTo(-34, 62, -58, 34, -54, 2);
    ctx.bezierCurveTo(-52, -11, -50, -24, -48, -34);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.24)";
    ctx.beginPath();
    ctx.ellipse(-28, -42, 18, 30, -0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#A31622";
    ctx.beginPath();
    ctx.moveTo(-42, 8);
    ctx.bezierCurveTo(-58, 12, -66, 34, -56, 50);
    ctx.bezierCurveTo(-50, 62, -34, 58, -26, 44);
    ctx.bezierCurveTo(-20, 34, -24, 17, -42, 8);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,190,190,0.48)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(-42, -50);
    ctx.bezierCurveTo(-18, -68, 34, -58, 48, -24);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#7A1118";
    rounded(ctx, -42, 54, 84, 48, 14);
    ctx.fill();
    ctx.fillStyle = "#9D1821";
    ctx.beginPath();
    ctx.moveTo(-42, 54);
    ctx.quadraticCurveTo(0, 42, 42, 54);
    ctx.lineTo(38, 66);
    ctx.quadraticCurveTo(0, 58, -38, 66);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#E9B5B5";
    ctx.lineWidth = 1.4;
    for (let i = -24; i <= 24; i += 12) {
      ctx.beginPath();
      ctx.moveTo(i, 64);
      ctx.lineTo(i + 7, 92);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(-35, 96, 70, 5);

    ctx.restore();
  }

  function drawImpacts(dt) {
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const ripple = state.ripples[i];
      ripple.life -= dt * 1.8;
      ctx.save();
      ctx.globalAlpha = Math.max(0, ripple.life);
      ctx.strokeStyle = "#FFF4C2";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ripple.x, ripple.y, (1 - ripple.life) * 28 + 6, (1 - ripple.life) * 18 + 4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      if (ripple.life <= 0) state.ripples.splice(i, 1);
    }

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
      if (spark.dust) {
        ctx.fillStyle = "#A98E72";
        ctx.fillRect(spark.x - 2, spark.y - 2, 5, 5);
      } else {
        ctx.strokeStyle = i % 2 ? "#FFF4C2" : "#D4AF37";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(spark.x, spark.y);
        ctx.lineTo(spark.x - spark.vx * 0.04, spark.y - spark.vy * 0.04);
        ctx.stroke();
      }
      if (spark.life <= 0) state.sparks.splice(i, 1);
    }
    ctx.globalAlpha = 1;
  }

  function drawBelt() {
    if (!state.beltDrop) return;
    const progress = Math.min(1, state.beltDrop);
    const y = progress < 0.85 ? -220 + progress * 430 : height * 0.29;
    const rotation = reducedMotion ? 0 : Math.sin(state.finaleTime * 1.8) * 0.08;
    ctx.save();
    ctx.translate(width * 0.5, y);
    ctx.rotate(rotation);
    ctx.scale(reducedMotion ? 1 : 0.55 + Math.sin(state.finaleTime * 2) * 0.02 + progress * 0.45, 1);

    const strap = ctx.createLinearGradient(-260, 0, 260, 0);
    strap.addColorStop(0, "#064F2A");
    strap.addColorStop(0.18, "#159455");
    strap.addColorStop(0.5, "#35C675");
    strap.addColorStop(0.82, "#159455");
    strap.addColorStop(1, "#064F2A");
    ctx.fillStyle = strap;
    rounded(ctx, -260, -48, 520, 96, 18);
    ctx.fill();
    ctx.strokeStyle = "#D4AF37";
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 7]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#D4AF37";
    [-210, -150, 150, 210].forEach((x) => {
      ctx.beginPath();
      ctx.moveTo(x - 38, -38);
      ctx.lineTo(x + 38, -38);
      ctx.lineTo(x + 30, 38);
      ctx.lineTo(x - 30, 38);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#FFF1A8";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = ["#2563EB", "#B91C1C", "#F4F4F0", "#D4AF37"][x < 0 ? 0 : 1];
      ctx.beginPath();
      ctx.arc(x, 0, 13, 0, Math.PI * 2);
      ctx.fill();
    });

    const plate = ctx.createLinearGradient(-110, -100, 110, 100);
    plate.addColorStop(0, "#FFF1A8");
    plate.addColorStop(0.22, "#C98B20");
    plate.addColorStop(0.48, "#FFF3B0");
    plate.addColorStop(0.72, "#A86B12");
    plate.addColorStop(1, "#FFF1A8");
    ctx.fillStyle = plate;
    ctx.beginPath();
    ctx.moveTo(-98, -92);
    ctx.lineTo(98, -92);
    ctx.lineTo(118, -62);
    ctx.lineTo(118, 62);
    ctx.lineTo(98, 92);
    ctx.lineTo(-98, 92);
    ctx.lineTo(-118, 62);
    ctx.lineTo(-118, -62);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#FFF7C2";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = "#7A520F";
    ctx.font = "900 27px Inter";
    ctx.textAlign = "center";
    ctx.fillText("CHAMPION", 0, -38);
    ctx.fillStyle = "#FFF8D2";
    ctx.font = "900 18px Inter";
    ctx.fillText("ALI MAMMADLI", 0, 72);

    ctx.fillStyle = "#A31622";
    ctx.beginPath();
    ctx.ellipse(-18, 18, 28, 22, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFF0B0";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-32, 12);
    ctx.lineTo(-42, 36);
    ctx.moveTo(-18, 8);
    ctx.lineTo(-24, 40);
    ctx.stroke();
    ctx.fillStyle = "#FFF";
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI * 2 / 12;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * 78, Math.sin(angle) * 78, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    const shineX = ((state.finaleTime * 180) % 320) - 160;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-98, -92);
    ctx.lineTo(98, -92);
    ctx.lineTo(118, 92);
    ctx.lineTo(-118, 92);
    ctx.closePath();
    ctx.clip();
    const shine = ctx.createLinearGradient(shineX - 30, 0, shineX + 30, 0);
    shine.addColorStop(0, "rgba(255,255,255,0)");
    shine.addColorStop(0.5, "rgba(255,255,255,0.75)");
    shine.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = shine;
    ctx.fillRect(shineX - 35, -100, 70, 200);
    ctx.restore();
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

  function drawFinaleSequence(time) {
    if (!state.finale) return;
    const t = state.finaleTime;
    ctx.fillStyle = `rgba(4,6,10,${t < 4.8 ? 0.58 : 0.28})`;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(width * 0.5, height * 0.35);
    ctx.rotate(time * (reducedMotion ? 0 : 0.00012));
    for (let i = 0; i < 16; i++) {
      ctx.rotate(Math.PI * 2 / 16);
      ctx.fillStyle = i % 2 ? "rgba(212,175,55,0.10)" : "rgba(255,244,194,0.16)";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-36, -300);
      ctx.lineTo(36, -300);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.textAlign = "center";
    if (t < 1.9) {
      const chars = Math.floor(Math.min(t / 0.055, 38));
      const text = "AND THE NEW CHAMPION IS...";
      ctx.fillStyle = "#FFF4C2";
      ctx.font = "900 24px Inter";
      ctx.fillText(text.slice(0, chars), width * 0.5, height * 0.16);
    } else if (t < 3.4) {
      ctx.fillStyle = "rgba(4,6,10,0.12)";
      ctx.fillRect(0, 0, width, height);
    } else {
      const nameAge = t - 3.4;
      const pop = reducedMotion ? 1 : Math.min(1.35, 0.55 + nameAge * 2.4);
      ctx.fillStyle = "#FFF4C2";
      ctx.save();
      ctx.translate(width * 0.5, height * 0.16);
      ctx.scale(pop, pop);
      ctx.font = "900 42px Inter";
      ctx.shadowColor = "#D4AF37";
      ctx.shadowBlur = 24;
      ctx.textAlign = "center";
      ctx.fillText("ALI MAMMADLI!", 0, 0);
      ctx.shadowBlur = 0;
      ctx.restore();
      if (nameAge < 0.35) {
        ctx.fillStyle = `rgba(255,255,255,${(0.35 - nameAge) * 2})`;
        ctx.fillRect(0, 0, width, height);
        for (let i = 0; i < 28; i++) {
          const angle = i * Math.PI * 2 / 28;
          const radius = 30 + nameAge * 280;
          ctx.fillStyle = i % 2 ? "#D4AF37" : "#FFF4C2";
          ctx.fillRect(width * 0.5 + Math.cos(angle) * radius - 3, height * 0.16 + Math.sin(angle) * radius - 3, 6, 6);
        }
      }
    }

    if (state.shockwave > 0) {
      ctx.strokeStyle = `rgba(255,214,92,${state.shockwave})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.36, (1 - state.shockwave) * 260 + 40, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (t > 3.5) {
      ctx.fillStyle = "#111827";
      for (let i = 0; i < 10; i++) {
        const cx = width * (0.05 + i * 0.1);
        ctx.beginPath();
        ctx.arc(cx, height * 0.82, 10, Math.PI, 0);
        ctx.fillRect(cx - 10, height * 0.82, 20, 42);
        ctx.fill();
        ctx.strokeStyle = "#111827";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx - 8, height * 0.84);
        ctx.lineTo(cx - 24, height * (0.68 + (i % 2) * 0.04));
        ctx.moveTo(cx + 8, height * 0.84);
        ctx.lineTo(cx + 24, height * (0.68 + (i % 3) * 0.03));
        ctx.stroke();
      }
    }

    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${state.flash * 2})`;
      ctx.fillRect(0, 0, width, height);
    }
  }

  function update(dt, time) {
    if (state.finale) {
      state.finaleTime += dt;
      state.lights = Math.min(1, state.lights + dt * 0.5);
      state.shake = Math.max(0, state.shake - 18 * dt);
      state.flash = Math.max(0, state.flash - dt);
      state.shockwave = Math.max(0, state.shockwave - dt * 0.5);
      if (state.finaleTime > 2.2 && state.beltDrop < 1) {
        state.beltDropVelocity += dt * 2.8;
        state.beltDrop = Math.min(1, state.beltDrop + state.beltDropVelocity * dt);
        if (state.beltDrop >= 1 && state.shockwave === 0) {
          state.shockwave = 1;
          state.shake = 14;
          state.flash = 0.25;
          for (let i = 0; i < 45; i++) {
            const angle = Math.random() * Math.PI * 2;
            state.sparks.push({
              x: width * 0.5,
              y: height * 0.36,
              vx: Math.cos(angle) * (80 + Math.random() * 180),
              vy: Math.sin(angle) * (80 + Math.random() * 180),
              life: 0.8 + Math.random() * 0.8
            });
          }
        }
      }
      if (state.finaleTime > 4.8) {
        document.querySelector(".finale").classList.add("show");
      }
      for (const piece of state.confetti) {
        piece.x += piece.vx * dt;
        piece.y += piece.vy * dt;
        piece.vy += 18 * dt;
        if (piece.y > height + 20) piece.y = -20;
      }
      return;
    }
    const stiffness = reducedMotion ? 18 : 48;
    const damping = reducedMotion ? 8 : 3.2;
    state.bagVelocity += -state.bagAngle * stiffness * dt;
    state.bagVelocity *= Math.exp(-damping * dt);
    state.bagAngle += state.bagVelocity * dt;
    state.bagWobble *= Math.exp(-7 * dt);
    state.bagSquashX *= Math.exp(-12 * dt);
    state.bagSquashY *= Math.exp(-12 * dt);
    state.chainJitter *= Math.exp(-10 * dt);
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
    drawFinaleSequence(time);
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
    if (!event.target.closest(".story-card") && !event.target.closest(".finale")) {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) * (width / rect.width);
      const y = (event.clientY - rect.top) * (height / rect.height);
      punch(x, y);
    }
  });
  window.addEventListener("keydown", (event) => {
    if (event.code === "Space") {
      event.preventDefault();
      if (!event.repeat) punch();
    }
  });
  document.querySelector(".restart-button").addEventListener("click", restart);
  document.querySelector(".restart-button-finale").addEventListener("click", restart);
  document.querySelector(".skip-button").addEventListener("click", skipToFinale);
  document.querySelector(".sound-toggle").addEventListener("click", (event) => {
    state.muted = !state.muted;
    event.currentTarget.textContent = state.muted ? "Sound: Off" : "Sound: On";
    event.currentTarget.setAttribute("aria-pressed", String(!state.muted));
  });
  document.querySelector(".modal-close").addEventListener("click", closeCard);
  document.querySelector(".modal-prev").addEventListener("click", () => showModalCard(state.modalIndex - 1, "prev"));
  document.querySelector(".modal-next").addEventListener("click", () => showModalCard(state.modalIndex + 1, "next"));
  document.querySelector(".card-modal").addEventListener("click", (event) => {
    if (event.target.classList.contains("card-modal")) closeCard();
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeCard();
    if (document.querySelector(".card-modal").classList.contains("open")) {
      if (event.key === "ArrowLeft") showModalCard(state.modalIndex - 1, "prev");
      if (event.key === "ArrowRight") showModalCard(state.modalIndex + 1, "next");
    }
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

  let swipeStartX = 0;
  document.querySelector(".card-modal").addEventListener("pointerdown", (event) => {
    swipeStartX = event.clientX;
  });
  document.querySelector(".card-modal").addEventListener("pointerup", (event) => {
    const distance = event.clientX - swipeStartX;
    if (Math.abs(distance) > 50) {
      showModalCard(state.modalIndex + (distance < 0 ? 1 : -1), distance < 0 ? "next" : "prev");
    }
  });

  resizeCanvas();
  createDust();
  updateProgress();
  requestAnimationFrame(loop);
})();
