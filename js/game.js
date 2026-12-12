(() => {
  const canvas = document.getElementById("fight-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;

  const chapters = [
    { title: "Education", icon: "🎓", text: "I'm studying Information Technology at ADA University. 2nd year." },
    { title: "Volunteering", icon: "🗣️", text: "I volunteered at the university's Language Olympiad." },
    { title: "Work", icon: "🧭", text: "I worked as a tour guide at a travel company." },
    { title: "Projects", icon: "💻", text: "My projects include Logic Gates, Hour of Code, and the Line-Following Robot." },
    { title: "Boxing & Games", icon: "🥊", text: "In my free time, I train in boxing. It teaches me discipline, patience, and never giving up. I'm also into video games. They're fun to play, and they make me curious about how games are actually built." }
  ];

  const state = {
    punches: 0,
    chapter: 0,
    leftPunch: true,
    leftGlove: 0,
    rightGlove: 0,
    gloveTargets: { left: null, right: null },
    bagAngle: 0,
    bagVelocity: 0,
    bagWobble: 0,
    bagSquashX: 0,
    bagSquashY: 0,
    chainJitter: 0,
    lastHitTime: 0,
    shake: 0,
    flash: 0,
    impacts: [],
    sparks: [],
    ripples: [],
    confetti: [],
    dust: [],
    mouseX: 0,
    mouseY: 0,
    muted: true,
    lights: 0,
    finale: false,
    finaleTime: 0,
    beltDrop: 0,
    beltVelocity: 0,
    shockwave: 0,
    canContinue: false,
    leaving: false,
    complete: false,
    fade: 1,
    modalIndex: 0,
    menuOpen: true,
    volume: 70
  };

  let width = 960;
  let height = 540;
  let dpr = 1;
  let lastTime = performance.now();
  let audioContext = null;
  const savedVolume = Number(localStorage.getItem("boxing-volume"));
  if (Number.isFinite(savedVolume) && savedVolume >= 0 && savedVolume <= 100) state.volume = savedVolume;

  const gymImage = new Image();
  const bagImage = new Image();
  const glovesImage = new Image();
  const beltImage = new Image();
  gymImage.src = "images/gym-bg.png";
  bagImage.src = "images/bag.png";
  glovesImage.src = "images/gloves.png";
  beltImage.src = "images/belt.png";

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createDust() {
    state.dust = [];
    for (let i = 0; i < 44; i++) {
      state.dust.push({
        x: width * (0.22 + Math.random() * 0.56),
        y: height * (0.05 + Math.random() * 0.68),
        r: 0.5 + Math.random() * 1.3,
        phase: Math.random() * Math.PI * 2,
        speed: 0.08 + Math.random() * 0.16
      });
    }
  }

  function getBagGeometry() {
    const anchorX = width * 0.5;
    const bagTop = height * 0.06;
    const bagWidth = Math.min(210, width * 0.22);
    const bagHeight = Math.min(500, bagWidth * 2.05);
    const bagX = anchorX + Math.sin(state.bagAngle) * 118;
    return { anchorX, bagTop, bagWidth, bagHeight, bagX };
  }

  function playPunchSound() {
    if (state.muted) return;
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    const now = audioContext.currentTime;
    const size = audioContext.sampleRate * 0.12;
    const buffer = audioContext.createBuffer(1, size, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / size, 2);
    }
    const noise = audioContext.createBufferSource();
    noise.buffer = buffer;
    const filter = audioContext.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 520 + Math.random() * 180;
    const noiseGain = audioContext.createGain();
    noiseGain.gain.setValueAtTime(0.18 * state.volume / 100, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(audioContext.destination);
    noise.start(now);

    const thump = audioContext.createOscillator();
    const thumpGain = audioContext.createGain();
    thump.type = "sine";
    thump.frequency.setValueAtTime(72 + Math.random() * 18, now);
    thump.frequency.exponentialRampToValueAtTime(38, now + 0.09);
    thumpGain.gain.setValueAtTime(0.34 * state.volume / 100, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    thump.connect(thumpGain);
    thumpGain.connect(audioContext.destination);
    thump.start(now);
    thump.stop(now + 0.13);

    const rattle = audioContext.createOscillator();
    const rattleGain = audioContext.createGain();
    rattle.type = "square";
    rattle.frequency.setValueAtTime(900 + Math.random() * 300, now);
    rattleGain.gain.setValueAtTime(0.018 * state.volume / 100, now);
    rattleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    rattle.connect(rattleGain);
    rattleGain.connect(audioContext.destination);
    rattle.start(now);
    rattle.stop(now + 0.06);
  }

  function punch(targetX, targetY) {
    if (state.finale || state.complete) return;

    const bag = getBagGeometry();
    let hitX = bag.bagX;
    let hitY = bag.bagTop + bag.bagHeight * 0.48;
    if (Number.isFinite(targetX) && Number.isFinite(targetY)) {
      const dx = targetX - bag.bagX;
      const dy = targetY - bag.bagTop;
      if (Math.abs(dx) <= bag.bagWidth * 0.5 && dy >= 0 && dy <= bag.bagHeight) {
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
    state.bagVelocity += (side < 0 ? 1 : -1) * (0.12 + Math.abs(side) * 0.1 + rapid);
    state.bagWobble += (hitHeight > 0.62 ? 1 : 0.55) * (side < 0 ? 1 : -1);
    state.bagSquashX = -clamp(side, -1, 1) * 0.08;
    state.bagSquashY = hitHeight > 0.62 ? 0.06 : -0.04;
    state.chainJitter = 1;
    state.shake = 5;

    state.impacts.push({
      x: hitX,
      y: hitY,
      word: ["POW!", "BAM!", "WHAM!", "BOOM!"][Math.floor(Math.random() * 4)],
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
    const fill = document.querySelector(".progress-fill");
    const label = document.querySelector(".progress-label");
    const track = document.querySelector(".progress-track");
    if (fill) fill.style.width = `${Math.min(state.punches / 15, 1) * 100}%`;
    if (label) label.textContent = `Chapter ${Math.min(state.chapter + 1, 5)} / 5`;
    if (track) track.setAttribute("aria-valuenow", String(state.punches));
  }

  function unlockChapter() {
    state.chapter++;
    const card = document.querySelector(`[data-chapter="${state.chapter}"]`);
    if (!card) return;
    card.classList.remove("hidden");
    card.classList.add("unlocking");
    const toast = document.querySelector(".chapter-toast");
    const label = document.querySelector(".progress-label");
    if (label) label.textContent = `Chapter ${state.chapter} / 5`;
    if (toast) {
      toast.textContent = `Chapter ${state.chapter} unlocked`;
      toast.classList.add("show");
      setTimeout(() => toast.classList.remove("show"), 1800);
    }
    setTimeout(() => card.classList.remove("unlocking"), 1400);
    if (state.chapter === 5) setTimeout(startFinale, reducedMotion ? 300 : 1700);
  }

  function restart() {
    state.punches = 0;
    state.chapter = 0;
    state.leftPunch = true;
    state.leftGlove = 0;
    state.rightGlove = 0;
    state.gloveTargets = { left: null, right: null };
    state.bagAngle = 0;
    state.bagVelocity = 0;
    state.bagWobble = 0;
    state.bagSquashX = 0;
    state.bagSquashY = 0;
    state.impacts = [];
    state.sparks = [];
    state.ripples = [];
    state.confetti = [];
    state.finale = false;
    state.finaleTime = 0;
    state.beltDrop = 0;
    state.beltVelocity = 0;
    state.shockwave = 0;
    state.canContinue = false;
    state.leaving = false;
    state.complete = false;
    state.fade = 1;
    state.lights = 0;
    document.querySelectorAll(".story-card").forEach((card) => {
      card.classList.add("hidden");
      card.classList.remove("unlocking");
    });
    const finale = document.querySelector(".finale");
    if (finale) finale.classList.remove("show");
    updateProgress();
  }

  function skipToFinale() {
    document.querySelectorAll(".story-card").forEach((card) => {
      card.classList.remove("hidden");
      card.classList.toggle("unlocking", !reducedMotion);
      setTimeout(() => card.classList.remove("unlocking"), 1400);
    });
    state.punches = 15;
    state.chapter = 5;
    updateProgress();
    startFinale();
  }

  function startFinale() {
    state.finale = true;
    state.finaleTime = 0;
    state.beltDrop = 0;
    state.beltVelocity = 0;
    state.shockwave = 0;
    state.canContinue = false;
    state.leaving = false;
    state.complete = false;
    state.fade = 1;
    state.lights = 1;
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

  function continueFinale() {
    if (!state.canContinue || state.leaving || state.complete) return;
    state.leaving = true;
  }

  function openCard(card) {
    const index = Number(card.dataset.chapter) - 1;
    state.modalIndex = index;
    showModalCard(index, "open");
  }

  function showModalCard(index, direction) {
    if (index < 0) index = chapters.length - 1;
    if (index >= chapters.length) index = 0;
    const wallCard = document.querySelector(`[data-chapter="${index + 1}"]`);
    if (wallCard && wallCard.classList.contains("hidden")) return;

    state.modalIndex = index;
    const modalCard = document.querySelector(".modal-card");
    if (direction !== "open" && !reducedMotion) {
      modalCard.classList.remove("slide-left", "slide-right");
      modalCard.classList.add(direction === "next" ? "slide-left" : "slide-right");
      setTimeout(() => modalCard.classList.remove("slide-left", "slide-right"), 380);
    }
    const chapter = chapters[index];
    document.querySelector(".modal-icon").textContent = chapter.icon;
    document.querySelector(".modal-title").textContent = chapter.title;
    document.querySelector(".modal-text").textContent = chapter.text;
    const projectLink = document.querySelector(".modal-project-link");
    if (projectLink) projectLink.hidden = index !== 3;
    const dots = document.querySelector(".modal-dots");
    if (dots) {
      dots.innerHTML = chapters.map((_, dotIndex) =>
        `<span class="${dotIndex === index ? "active" : ""}" aria-label="Chapter ${dotIndex + 1}"></span>`
      ).join("");
    }
    document.querySelector(".card-modal").classList.add("open");
  }

  function closeCard() {
    const modal = document.querySelector(".card-modal");
    if (reducedMotion) {
      modal.classList.remove("open");
      return;
    }
    modal.classList.add("closing");
    setTimeout(() => modal.classList.remove("open", "closing"), 260);
  }

  function roundedRect(context, x, y, w, h, r) {
    context.beginPath();
    context.roundRect(x, y, w, h, r);
  }

  function drawGym(time) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (gymImage.complete) {
      const scale = Math.max(width / gymImage.naturalWidth, height / gymImage.naturalHeight);
      const drawW = gymImage.naturalWidth * scale;
      const drawH = gymImage.naturalHeight * scale;
      ctx.drawImage(
        gymImage,
        (width - drawW) / 2 - state.mouseX * 5,
        (height - drawH) / 2 - state.mouseY * 3,
        drawW,
        drawH
      );
      ctx.fillStyle = "rgba(8,10,14,0.28)";
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.fillStyle = "#15181d";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.10 + Math.sin(time * 0.004) * 0.025;
    ctx.fillStyle = "#F6C98A";
    ctx.beginPath();
    ctx.moveTo(width * 0.46, 0);
    ctx.lineTo(width * 0.54, 0);
    ctx.lineTo(width * 0.66, height * 0.78);
    ctx.lineTo(width * 0.34, height * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const vignette = ctx.createRadialGradient(width * 0.5, height * 0.48, height * 0.12, width * 0.5, height * 0.48, width * 0.62);
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(0.72, "rgba(0,0,0,0.18)");
    vignette.addColorStop(1, "rgba(0,0,0,0.58)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);

    for (const particle of state.dust) {
      particle.phase += particle.speed * 0.016;
      const x = particle.x + Math.sin(particle.phase) * 8 + state.mouseX * 8;
      const y = particle.y + Math.cos(particle.phase * 0.7) * 5 + state.mouseY * 5;
      ctx.globalAlpha = state.lights ? 0.18 : 0.10;
      ctx.fillStyle = "#FFF3C4";
      ctx.fillRect(Math.round(x), Math.round(y), particle.r > 1 ? 2 : 1, particle.r > 1 ? 2 : 1);
    }
    ctx.globalAlpha = 1;
  }

  function drawBag() {
    const bag = getBagGeometry();
    ctx.save();
    ctx.translate(bag.bagX, bag.bagTop);
    ctx.rotate(state.bagAngle * 0.42 + state.bagWobble * 0.018);
    ctx.scale(1 + state.bagSquashX, 1 + state.bagSquashY);
    ctx.imageSmoothingEnabled = false;
    if (bagImage.complete) {
      const imageWidth = bag.bagWidth * 1.34;
      const imageHeight = bag.bagHeight * 1.24;
      ctx.drawImage(bagImage, -imageWidth / 2, -bag.bagTop, imageWidth, imageHeight);
    }
    ctx.restore();
  }

  function drawGloves(time) {
    const bob = reducedMotion ? 0 : Math.sin(time * 0.0022) * 5;
    const leftX = width * 0.36;
    const rightX = width * 0.64;
    const baseY = height * 0.96 + bob;
    const leftProgress = Math.sin(state.leftGlove * Math.PI / 2);
    const rightProgress = Math.sin(state.rightGlove * Math.PI / 2);
    const leftTarget = state.gloveTargets.left;
    const rightTarget = state.gloveTargets.right;
    const leftGuardRotation = 0.42;
    const rightGuardRotation = -0.42;

    const leftXTarget = leftTarget ? leftTarget.x : leftX;
    const leftYTarget = leftTarget ? leftTarget.y : baseY - 82;
    const rightXTarget = rightTarget ? rightTarget.x : rightX;
    const rightYTarget = rightTarget ? rightTarget.y : baseY - 82;

    const leftPunchRotation = leftTarget
      ? clamp(Math.atan2(leftTarget.y - baseY, leftTarget.x - leftX) + Math.PI / 2, -1.05, 1.05)
      : leftGuardRotation;
    const rightPunchRotation = rightTarget
      ? clamp(Math.atan2(rightTarget.y - baseY, rightTarget.x - rightX) + Math.PI / 2, -1.05, 1.05)
      : rightGuardRotation;

    drawGlove(
      leftX + (leftXTarget - leftX) * leftProgress,
      baseY + (leftYTarget - baseY) * leftProgress,
      leftGuardRotation + (leftPunchRotation - leftGuardRotation) * leftProgress,
      "left"
    );
    drawGlove(
      rightX + (rightXTarget - rightX) * rightProgress,
      baseY + (rightYTarget - baseY) * rightProgress,
      rightGuardRotation + (rightPunchRotation - rightGuardRotation) * rightProgress,
      "right"
    );
  }

  function drawGlove(x, y, rotation, side) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.imageSmoothingEnabled = false;
    if (glovesImage.complete) {
      if (side === "right") ctx.scale(-1, 1);
      ctx.drawImage(glovesImage, -124, -124, 248, 248);
    }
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
    }
    ctx.globalAlpha = 1;
  }

  function drawBelt() {
    if (!state.beltDrop) return;
    const progress = clamp(state.beltDrop, 0, 1);
    const y = progress < 0.85 ? -220 + progress * 500 : height * 0.50;
    const rotation = reducedMotion ? 0 : Math.sin(state.finaleTime * 1.8) * 0.08;
    ctx.save();
    ctx.translate(width * 0.5, y);
    ctx.rotate(rotation);
    ctx.imageSmoothingEnabled = false;
    if (beltImage.complete) ctx.drawImage(beltImage, -260, -108, 520, 216);
    ctx.restore();
  }

  function drawConfetti(dt) {
    for (const piece of state.confetti) {
      piece.x += piece.vx * dt;
      piece.y += piece.vy * dt;
      piece.vy += 18 * dt;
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

  function drawFinale(time) {
    if (!state.finale) return;
    const t = state.finaleTime;
    ctx.fillStyle = `rgba(4,6,10,${t < 4.8 ? 0.58 : 0.28})`;
    ctx.fillRect(0, 0, width, height);

    const beltCenterX = width * 0.5;
    const beltCenterY = height * 0.50;
    ctx.save();
    ctx.translate(beltCenterX, beltCenterY);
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
      const bannerW = Math.min(620, width * 0.82);
      ctx.fillStyle = "#F1E4C8";
      ctx.fillRect(width * 0.5 - bannerW / 2, height * 0.10 - 34, bannerW, 68);
      ctx.strokeStyle = "#8B1E1E";
      ctx.lineWidth = 2;
      ctx.strokeRect(width * 0.5 - bannerW / 2 + 7, height * 0.10 - 29, bannerW - 14, 58);
      ctx.fillStyle = "#8B1E1E";
      ctx.font = "900 24px 'Alfa Slab One', 'Graduate', 'Arial Black', serif";
      ctx.fillText("★  " + "AND THE NEW CHAMPION IS...".slice(0, chars) + "  ★", width * 0.5, height * 0.10);
    } else if (t < 4.4) {
      ctx.fillStyle = "rgba(4,6,10,0.12)";
      ctx.fillRect(0, 0, width, height);
    } else {
      const nameAge = t - 4.4;
      const pop = reducedMotion ? 1 : clamp(0.55 + nameAge * 2.4, 0.55, 1.35);
      ctx.save();
      ctx.translate(width * 0.5, height * 0.07);
      ctx.scale(pop, pop);
      ctx.textAlign = "center";
      const bannerW = Math.min(620, width * 0.82);
      ctx.fillStyle = "#8B1E1E";
      ctx.beginPath();
      ctx.moveTo(-bannerW * 0.5, -34);
      ctx.quadraticCurveTo(0, -48, bannerW * 0.5, -34);
      ctx.lineTo(bannerW * 0.44, 38);
      ctx.quadraticCurveTo(0, 48, -bannerW * 0.44, 38);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#F1E4C8";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#F1E4C8";
      ctx.font = "900 clamp(26px, 5vw, 52px) 'Alfa Slab One', 'Arial Black', serif";
      ctx.fillText("ALI MAMMADLI", 0, 14);
      ctx.font = "900 16px 'Graduate', monospace";
      ctx.fillText("WORLD CHAMPION", 0, 74);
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
      ctx.arc(width * 0.5, height * 0.50, (1 - state.shockwave) * 260 + 40, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (t > 6.4 && !state.leaving && !state.complete) {
      state.canContinue = true;
      if (reducedMotion || Math.floor(t * 2) % 2 === 0) {
        const hintW = Math.min(390, width * 0.78);
        ctx.fillStyle = "#F1E4C8";
        ctx.fillRect(width * 0.5 - hintW / 2, height - 64, hintW, 42);
        ctx.strokeStyle = "#8B1E1E";
        ctx.lineWidth = 2;
        ctx.strokeRect(width * 0.5 - hintW / 2 + 4, height - 60, hintW - 8, 34);
        ctx.fillStyle = "#8B1E1E";
        ctx.font = "900 15px 'Graduate', monospace";
        ctx.textAlign = "center";
        ctx.fillText(coarsePointer ? "★  TAP TO CONTINUE  ★" : "★  PRESS SPACE TO CONTINUE  ★", width * 0.5, height - 38);
      }
    }

    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${state.flash * 2})`;
      ctx.fillRect(0, 0, width, height);
    }
  }

  function update(dt) {
    if (state.menuOpen) return;
    if (state.finale) {
      state.finaleTime += dt;
      if (state.leaving) {
        state.fade = Math.max(0, state.fade - dt * 1.4);
        if (state.fade <= 0) {
          state.leaving = false;
          state.complete = true;
          const finale = document.querySelector(".finale");
          if (finale) finale.classList.add("show");
        }
        return;
      }
      state.shake = Math.max(0, state.shake - 18 * dt);
      state.flash = Math.max(0, state.flash - dt);
      state.shockwave = Math.max(0, state.shockwave - dt * 0.5);
      if (state.finaleTime > 2.2 && state.beltDrop < 1) {
        state.beltVelocity += dt * 2.8;
        state.beltDrop = Math.min(1, state.beltDrop + state.beltVelocity * dt);
        if (state.beltDrop >= 1 && state.shockwave === 0) {
          state.shockwave = 1;
          state.shake = 14;
          state.flash = 0.25;
        }
      }
      for (const piece of state.confetti) {
        piece.x += piece.vx * dt;
        piece.y += piece.vy * dt;
        piece.vy += 18 * dt;
        piece.rotation += piece.spin * dt;
        if (piece.y > height + 20) piece.y = -20;
      }
      return;
    }

    state.bagVelocity += -state.bagAngle * (reducedMotion ? 18 : 48) * dt;
    state.bagVelocity *= Math.exp(-(reducedMotion ? 8 : 3.2) * dt);
    state.bagAngle += state.bagVelocity * dt;
    state.bagWobble *= Math.exp(-7 * dt);
    state.bagSquashX *= Math.exp(-12 * dt);
    state.bagSquashY *= Math.exp(-12 * dt);
    state.chainJitter *= Math.exp(-10 * dt);
    state.shake = Math.max(0, state.shake - 18 * dt);
    state.flash = Math.max(0, state.flash - dt);
    state.leftGlove = Math.max(0, state.leftGlove - dt * 3.4);
    state.rightGlove = Math.max(0, state.rightGlove - dt * 3.4);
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
    drawFinale(time);
    drawBelt();
    drawConfetti(dt);
    if (state.leaving) {
      ctx.fillStyle = `rgba(4,6,10,${1 - state.fade})`;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }

  function loop(time) {
    const dt = Math.min((time - lastTime) / 1000, 0.034);
    lastTime = time;
    update(dt);
    render(dt, time);
    requestAnimationFrame(loop);
  }

  const arena = document.querySelector(".arena-canvas-wrap");
  if (arena) {
    arena.addEventListener("pointerdown", (event) => {
      if (state.menuOpen) return;
      if (state.finale && state.canContinue) {
        continueFinale();
        return;
      }
      if (!event.target.closest(".story-card") && !event.target.closest(".finale")) {
        const rect = canvas.getBoundingClientRect();
        const x = (event.clientX - rect.left) * (width / rect.width);
        const y = (event.clientY - rect.top) * (height / rect.height);
        punch(x, y);
      }
    });
    arena.addEventListener("mousemove", (event) => {
      const rect = canvas.getBoundingClientRect();
      state.mouseX = (event.clientX - rect.left) / rect.width - 0.5;
      state.mouseY = (event.clientY - rect.top) / rect.height - 0.5;
    });
  }

  window.addEventListener("keydown", (event) => {
    if (state.menuOpen) return;
    if (state.finale && state.canContinue && (event.code === "Space" || event.key === "Enter")) {
      event.preventDefault();
      if (!event.repeat) continueFinale();
      return;
    }
    if (event.code === "Space") {
      event.preventDefault();
      if (!event.repeat) punch();
    }
  });

  document.querySelector(".restart-button-finale")?.addEventListener("click", restart);
  const gameMenu = document.querySelector(".game-poster-menu");
  const startButton = document.querySelector(".poster-start");
  const resumeButton = document.querySelector(".poster-resume");
  const skipButton = document.querySelector(".poster-skip");
  const posterRestart = document.querySelector(".poster-restart");
  const volumeSlider = document.querySelector("#game-volume");

  function openGameMenu(paused) {
    state.menuOpen = true;
    if (startButton) startButton.hidden = paused;
    if (resumeButton) resumeButton.hidden = !paused;
    if (posterRestart) posterRestart.hidden = !paused;
    if (gameMenu) gameMenu.classList.add("open");
    if (gameMenu) gameMenu.setAttribute("aria-hidden", "false");
  }

  function closeGameMenu() {
    state.menuOpen = false;
    if (gameMenu) gameMenu.classList.remove("open");
    if (gameMenu) gameMenu.setAttribute("aria-hidden", "true");
  }

  if (volumeSlider) {
    volumeSlider.value = String(state.volume);
    volumeSlider.style.setProperty("--volume", `${state.volume}%`);
    const volumeOutput = document.querySelector("#game-volume-value");
    if (volumeOutput) volumeOutput.textContent = `${state.volume}%`;
    volumeSlider.addEventListener("input", () => {
      state.volume = Number(volumeSlider.value);
      volumeSlider.style.setProperty("--volume", `${state.volume}%`);
      if (volumeOutput) volumeOutput.textContent = `${state.volume}%`;
      localStorage.setItem("boxing-volume", String(state.volume));
      if (state.volume > 0) state.muted = false;
    });
  }
  startButton?.addEventListener("click", closeGameMenu);
  resumeButton?.addEventListener("click", closeGameMenu);
  skipButton?.addEventListener("click", () => {
    closeGameMenu();
    skipToFinale();
  });
  posterRestart?.addEventListener("click", () => {
    closeGameMenu();
    restart();
  });
  document.querySelector(".game-menu-button")?.addEventListener("click", () => openGameMenu(true));
  openGameMenu(false);

  document.querySelector(".modal-close")?.addEventListener("click", closeCard);
  document.querySelector(".modal-prev")?.addEventListener("click", () => showModalCard(state.modalIndex - 1, "prev"));
  document.querySelector(".modal-next")?.addEventListener("click", () => showModalCard(state.modalIndex + 1, "next"));
  document.querySelector(".card-modal")?.addEventListener("click", (event) => {
    if (event.target.classList.contains("card-modal")) closeCard();
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (document.querySelector(".card-modal")?.classList.contains("open")) {
        closeCard();
      } else if (state.menuOpen) {
        if (state.punches > 0 || state.chapter > 0) closeGameMenu();
      } else {
        openGameMenu(true);
      }
    }
    if (document.querySelector(".card-modal")?.classList.contains("open")) {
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
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      card.style.setProperty("--tilt-x", `${-(y / rect.height - 0.5) * 10}deg`);
      card.style.setProperty("--tilt-y", `${(x / rect.width - 0.5) * 10}deg`);
    });
    card.addEventListener("mouseleave", () => {
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
    });
  });

  let swipeStartX = 0;
  document.querySelector(".card-modal")?.addEventListener("pointerdown", (event) => {
    swipeStartX = event.clientX;
  });
  document.querySelector(".card-modal")?.addEventListener("pointerup", (event) => {
    const distance = event.clientX - swipeStartX;
    if (Math.abs(distance) > 50) {
      showModalCard(state.modalIndex + (distance < 0 ? 1 : -1), distance < 0 ? "next" : "prev");
    }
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
