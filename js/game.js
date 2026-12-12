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
    mouseX: 0,
    mouseY: 0,
    modalIndex: 0,
    finaleContinue: false,
    finaleLeaving: false,
    finaleComplete: false,
    finaleFade: 1
  };

  let width = 960;
  let height = 540;
  let dpr = 1;
  let audioContext = null;
  let lastTime = performance.now();
  const gymImage = new Image();
  const bagImage = new Image();
  const glovesImage = new Image();
  const beltImage = new Image();
  gymImage.src = "images/gym-bg.png";
  bagImage.src = "images/bag.png";
  glovesImage.src = "images/gloves.png";
  beltImage.src = "images/belt.png";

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
    const bagWidth = Math.min(190, width * 0.20);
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
    state.finaleContinue = false;
    state.finaleLeaving = false;
    state.finaleComplete = false;
    state.finaleFade = 1;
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

  function continueFinale() {
    if (!state.finaleContinue || state.finaleLeaving || state.finaleComplete) return;
    state.finaleLeaving = true;
  }

  function restart() {
    state.punches = 0;
    state.chapter = 0;
    state.leftPunch = false;
    state.rightGlove = 0;
    state.leftGlove = 0;
    state.finale = false;
    state.finaleContinue = false;
    state.finaleLeaving = false;
    state.finaleComplete = false;
    state.finaleFade = 1;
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
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (gymImage.complete) {
      const scale = Math.max(width / gymImage.naturalWidth, height / gymImage.naturalHeight);
      const drawW = gymImage.naturalWidth * scale;
      const drawH = gymImage.naturalHeight * scale;
      const parallaxX = state.mouseX * 5;
      const parallaxY = state.mouseY * 3;
      ctx.drawImage(gymImage, (width - drawW) / 2 - parallaxX, (height - drawH) / 2 - parallaxY, drawW, drawH);
      ctx.fillStyle = "rgba(8,10,14,0.28)";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.12 + Math.sin(time * 0.004) * 0.025;
    ctx.fillStyle = "#F6C98A";
    ctx.beginPath();
    ctx.moveTo(width * 0.46, 0);
    ctx.lineTo(width * 0.54, 0);
    ctx.lineTo(width * 0.66, height * 0.78);
    ctx.lineTo(width * 0.34, height * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const vignette = ctx.createRadialGradient(width / 2, height * 0.48, height * 0.12, width / 2, height * 0.48, width * 0.62);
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
    const { bagWidth, bagHeight, bagX, bagTop } = bag;
    const imageWidth = bagWidth * 1.18;
    const imageHeight = bagHeight * 1.12;
    ctx.save();
    ctx.translate(bagX, bagTop);
    ctx.rotate(state.bagAngle * 0.45 + state.bagWobble * 0.025);
    ctx.scale(1 + state.bagSquashX, 1 + state.bagSquashY);
    ctx.imageSmoothingEnabled = false;
    if (bagImage.complete) ctx.drawImage(bagImage, -imageWidth / 2, -12, imageWidth, imageHeight);
    ctx.restore();
    
  }

  function rounded(context, x, y, w, h, r) {
    context.beginPath();
    context.roundRect(x, y, w, h, r);
  }

  function drawGloves(time) {
    const bob = reducedMotion ? 0 : Math.sin(time * 0.0022) * 5;
    const leftX = width * 0.31;
    const rightX = width * 0.69;
    const baseY = height * 0.98 + bob;
    const leftTarget = state.gloveTargets.left;
    const rightTarget = state.gloveTargets.right;
    const leftProgress = Math.sin(state.leftGlove * Math.PI / 2);
    const rightProgress = Math.sin(state.rightGlove * Math.PI / 2);
    const leftGuardRotation = 0.42;
    const rightGuardRotation = -0.42;
    const leftXTarget = leftTarget ? leftTarget.x : leftX;
    const leftYTarget = leftTarget ? leftTarget.y : baseY - 82;
    const rightXTarget = rightTarget ? rightTarget.x : rightX;
    const rightYTarget = rightTarget ? rightTarget.y : baseY - 82;
    const leftPunchRotation = leftTarget
      ? Math.atan2(leftTarget.y - baseY, leftTarget.x - leftX) + Math.PI / 2
      : leftGuardRotation;
    const rightPunchRotation = rightTarget
      ? Math.atan2(rightTarget.y - baseY, rightTarget.x - rightX) - Math.PI / 2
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
    ctx.scale(side === "right" ? -1 : 1, 1);
    ctx.imageSmoothingEnabled = false;
    if (glovesImage.complete) ctx.drawImage(glovesImage, -112, -112, 224, 224);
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
    const y = progress < 0.85 ? -220 + progress * 500 : height * 0.50;
    const rotation = reducedMotion ? 0 : Math.sin(state.finaleTime * 1.8) * 0.08;
    ctx.save();
    ctx.translate(width * 0.5, y);
    ctx.rotate(rotation);
    ctx.scale(reducedMotion ? 1 : 0.55 + Math.sin(state.finaleTime * 2) * 0.02 + progress * 0.45, 1);
    ctx.imageSmoothingEnabled = false;
    if (beltImage.complete) ctx.drawImage(beltImage, -260, -108, 520, 216);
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
      const bannerW = Math.min(620, width * 0.82);
      ctx.fillStyle = "#F1E4C8";
      ctx.fillRect(width * 0.5 - bannerW / 2, height * 0.10 - 34, bannerW, 68);
      ctx.strokeStyle = "#8B1E1E";
      ctx.lineWidth = 2;
      ctx.strokeRect(width * 0.5 - bannerW / 2 + 7, height * 0.10 - 29, bannerW - 14, 58);
      ctx.fillStyle = "#8B1E1E";
      ctx.font = "900 24px 'Alfa Slab One', 'Graduate', 'Arial Black', serif";
      ctx.fillText("★  " + text.slice(0, chars) + "  ★", width * 0.5, height * 0.10);
    } else if (t < 4.4) {
      ctx.fillStyle = "rgba(4,6,10,0.12)";
      ctx.fillRect(0, 0, width, height);
    } else {
      const nameAge = t - 4.4;
      const pop = reducedMotion ? 1 : Math.min(1.35, 0.55 + nameAge * 2.4);
      ctx.save();
      ctx.translate(width * 0.5, height * 0.07);
      ctx.scale(pop, pop);
      ctx.textAlign = "center";
      const bannerW = Math.min(620, width * 0.82);
      ctx.fillStyle = "#8B1E1E";
      ctx.beginPath();
      ctx.moveTo(-bannerW * 0.50, -34);
      ctx.quadraticCurveTo(0, -48, bannerW * 0.50, -34);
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

      ctx.fillStyle = "#F1E4C8";
      ctx.font = "900 16px 'Graduate', monospace";
      ctx.fillText("WORLD CHAMPION", 0, 74);
      ctx.strokeStyle = "#F1E4C8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-bannerW * 0.42, 68);
      ctx.lineTo(-110, 68);
      ctx.moveTo(110, 68);
      ctx.lineTo(bannerW * 0.42, 68);
      ctx.stroke();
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


    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${state.flash * 2})`;
      ctx.fillRect(0, 0, width, height);
    }

    if (t > 6.4 && !state.finaleLeaving && !state.finaleComplete) {
      state.finaleContinue = true;
      if (reducedMotion || Math.floor(t * 2) % 2 === 0) {
        const hintW = Math.min(390, width * 0.78);
        ctx.fillStyle = "#F1E4C8";
        ctx.fillRect(width / 2 - hintW / 2, height - 64, hintW, 42);
        ctx.strokeStyle = "#8B1E1E";
        ctx.lineWidth = 2;
        ctx.strokeRect(width / 2 - hintW / 2 + 4, height - 60, hintW - 8, 34);
        ctx.fillStyle = "#8B1E1E";
        ctx.font = "900 15px 'Graduate', monospace";
        ctx.textAlign = "center";
        const isTouch = matchMedia("(pointer: coarse)").matches;
        ctx.fillText(isTouch ? "★  TAP TO CONTINUE  ★" : "★  PRESS SPACE TO CONTINUE  ★", width / 2, height - 38);
      }
    }
  }

  function update(dt, time) {
    if (state.finale) {
      state.finaleTime += dt;
      if (state.finaleLeaving) {
        state.finaleFade = Math.max(0, state.finaleFade - dt * 1.4);
        if (state.finaleFade <= 0) {
          state.finaleLeaving = false;
          state.finaleComplete = true;
          document.querySelector(".finale").classList.add("show");
        }
        return;
      }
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
    if (state.finaleLeaving) {
      ctx.fillStyle = `rgba(4,6,10,${1 - state.finaleFade})`;
      ctx.fillRect(0, 0, width, height);
    }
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
    if (state.finale && state.finaleContinue) {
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
  window.addEventListener("keydown", (event) => {
    if (state.finale && state.finaleContinue && (event.code === "Space" || event.key === "Enter")) {
      event.preventDefault();
      if (!event.repeat) continueFinale();
      return;
    }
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
  document.querySelector(".arena-canvas-wrap").addEventListener("mousemove", (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouseX = ((event.clientX - rect.left) / rect.width - 0.5);
    state.mouseY = ((event.clientY - rect.top) / rect.height - 0.5);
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
