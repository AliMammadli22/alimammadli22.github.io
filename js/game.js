(() => {
  const canvas = document.getElementById("fight-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  const roundNames = [
    "First Semester",
    "Teamwork",
    "Unexpected Situations",
    "Bugs",
    "Giving Up"
  ];
  const cards = [
    "At ADA University, I am studying Information Technology and am in my 2nd year.",
    "I volunteered at the university's Language Olympiad.",
    "I worked as a tour guide at a travel company.",
    "My projects include Logic Gates, Hour of Code, and the Line-Following Robot.",
    "My interests include boxing and video games."
  ];

  const keys = {};
  const state = {
    mode: "start",
    round: 1,
    time: 60,
    unlocked: 0,
    result: "",
    shake: 0,
    flash: 0,
    glitch: 0,
    counter: 0,
    counterText: 0,
    neverGiveUp: 0,
    cornerChoice: -1,
    dark: 0,
    swapped: 0,
    speedUp: 0,
    eventNext: 8,
    eventText: "",
    eventTextTime: 0,
    teammate: 0,
    sequence: [],
    sequenceProgress: 0,
    bugs: [],
    bugNext: 3.5,
    knockdown: 0,
    recoveryKeys: ["J", "K", "L", "J"],
    recoveryProgress: 0
  };

  const upgrades = { power: 1, stamina: 15, block: 0.28 };
  const player = {
    x: 285, y: 397, health: 100, stamina: 100,
    block: false, dodge: 0, dodgeCooldown: 0,
    attack: null, attackCooldown: 0, comboBuffer: [],
    comboTimer: 0, comboCount: 0, hitFlash: 0
  };
  const enemy = {
    x: 675, y: 397, health: 100, attack: null,
    attackCooldown: 1.4, windup: null, hitFlash: 0
  };

  const attacks = {
    jab: { damage: 7, stamina: 8, duration: 0.26, cooldown: 0.28, range: 175 },
    hook: { damage: 13, stamina: 15, duration: 0.42, cooldown: 0.48, range: 190 },
    uppercut: { damage: 19, stamina: 28, duration: 0.58, cooldown: 0.72, range: 165 }
  };
  const enemyAttacks = {
    jab: { damage: 6, duration: 0.18, windup: 0.55, range: 185, color: "#67e8f9" },
    hook: { damage: 11, duration: 0.25, windup: 0.82, range: 205, color: "#ffd166" },
    uppercut: { damage: 16, duration: 0.32, windup: 1.05, range: 175, color: "#ff4d8d" }
  };

  let lastTime = performance.now();
  let tutorialProgress = 0;

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function randomSequence() {
    const types = ["jab", "hook", "uppercut"];
    return Array.from({ length: 3 }, () => types[Math.floor(Math.random() * types.length)]);
  }
  function shortName(type) { return type === "jab" ? "J" : type === "hook" ? "K" : "L"; }
  function tutorialAdvance(step) {
    if (state.round === 1 && tutorialProgress === step) tutorialProgress++;
  }

  function resetRound() {
    state.mode = "fight";
    state.time = 60;
    state.shake = 0;
    state.flash = 0;
    state.glitch = 0;
    state.counter = 0;
    state.counterText = 0;
    state.neverGiveUp = 0;
    state.dark = 0;
    state.swapped = 0;
    state.speedUp = 0;
    state.eventNext = 7 + Math.random() * 3;
    state.eventText = "";
    state.eventTextTime = 0;
    state.teammate = 0;
    state.sequence = randomSequence();
    state.sequenceProgress = 0;
    state.bugs = [];
    state.bugNext = 3.5;
    state.knockdown = 0;
    state.recoveryProgress = 0;
    player.x = 285;
    player.health = 100;
    player.stamina = 100;
    player.block = false;
    player.dodge = 0;
    player.dodgeCooldown = 0;
    player.attack = null;
    player.attackCooldown = 0;
    player.comboBuffer = [];
    player.comboTimer = 0;
    player.comboCount = 0;
    player.hitFlash = 0;
    enemy.x = 675;
    enemy.health = state.round === 5 ? 180 : state.round === 4 ? 130 : state.round === 3 ? 120 : state.round === 2 ? 110 : 100;
    enemy.attack = null;
    enemy.attackCooldown = 1.2;
    enemy.windup = null;
    enemy.hitFlash = 0;
  }

  function startGame() {
    state.round = 1;
    state.unlocked = 0;
    upgrades.power = 1;
    upgrades.stamina = 15;
    upgrades.block = 0.28;
    tutorialProgress = 0;
    resetRound();
  }

  function playerAttack(type) {
    if (state.mode !== "fight" || player.attackCooldown > 0 || player.attack) return;
    const data = attacks[type];
    if (player.stamina < data.stamina) return;
    player.stamina -= data.stamina;
    player.attack = { type, timer: data.duration, hit: false };
    player.attackCooldown = data.cooldown;
    if (type === "jab") tutorialAdvance(1);

    if (state.round === 2) checkTeamSequence(type);

    player.comboBuffer.push(type);
    if (player.comboTimer <= 0) player.comboBuffer = [type];
    player.comboTimer = 1.1;
    if (player.comboBuffer.length > 3) player.comboBuffer.shift();
    if (player.comboBuffer.join("-") === "jab-jab-hook") {
      player.comboBuffer = [];
      player.comboCount++;
      tutorialAdvance(4);
      state.flash = 0.12;
      dealPlayerHit("jab-jab-hook", 18);
    } else if (Math.abs(enemy.x - player.x) <= data.range) {
      dealPlayerHit(type);
    }

    if (state.round === 4) punchBug();
  }

  function checkTeamSequence(type) {
    if (type === state.sequence[state.sequenceProgress]) {
      state.sequenceProgress++;
      state.teammate = clamp(state.teammate + 10, 0, 100);
      if (state.sequenceProgress === state.sequence.length) {
        state.sequence = randomSequence();
        state.sequenceProgress = 0;
        state.teammate = clamp(state.teammate + 20, 0, 100);
        state.flash = 0.08;
      }
    } else {
      state.sequenceProgress = 0;
      state.teammate = clamp(state.teammate - 5, 0, 100);
    }
  }

  function teammateAssist() {
    if (state.mode !== "fight" || state.round !== 2 || state.teammate < 100) return;
    state.teammate = 0;
    enemy.health = clamp(enemy.health - 28 * upgrades.power, 0, enemy.health);
    enemy.hitFlash = 0.25;
    state.shake = 12;
    state.flash = 0.16;
  }

  function dealPlayerHit(type, specialDamage) {
    if (player.attack && player.attack.hit) return;
    let damage = specialDamage || attacks[type].damage;
    damage *= upgrades.power;
    if (state.neverGiveUp > 0) damage *= 1.6;
    if (state.counter > 0) {
      damage *= 2;
      state.counterText = 1;
      state.counter = 0;
    }
    enemy.health = clamp(enemy.health - damage, 0, enemy.health);
    enemy.hitFlash = 0.16;
    state.shake = type === "uppercut" ? 10 : 7;
    state.flash = Math.max(state.flash, 0.08);
    player.comboCount++;
    if (player.attack) player.attack.hit = true;
  }

  function dodge() {
    if (state.mode !== "fight" || player.dodgeCooldown > 0) return;
    player.dodge = 0.38;
    player.dodgeCooldown = 1.15;
    tutorialAdvance(2);
  }

  function enemyChooseAttack() {
    const roll = Math.random();
    const type = roll < 0.45 ? "jab" : roll < 0.78 ? "hook" : "uppercut";
    const speed = state.speedUp > 0 ? 0.65 : 1;
    enemy.windup = { type, timer: enemyAttacks[type].windup * speed };
  }

  function resolveEnemyHit(type) {
    if (enemy.attack && enemy.attack.hit) return;
    if (player.dodge > 0) {
      state.counter = 1.1;
      state.counterText = 1.1;
      enemy.attack.hit = true;
      state.shake = 3;
      return;
    }
    let damage = enemyAttacks[type].damage * (state.round === 5 ? 1.35 : 1);
    if (player.block) {
      damage = Math.ceil(damage * upgrades.block);
      tutorialAdvance(3);
    }
    player.health = clamp(player.health - damage, 0, 100);
    player.hitFlash = 0.18;
    state.shake = 9;
    state.flash = 0.12;
    if (enemy.attack) enemy.attack.hit = true;

    if (state.round === 5 && player.health <= 0) beginKnockdown();
  }

  function beginKnockdown() {
    if (state.mode !== "fight") return;
    state.mode = "knockdown";
    state.knockdown = 10;
    state.recoveryProgress = 0;
  }

  function recoveryKey(key) {
    if (state.mode !== "knockdown") return;
    const wanted = state.recoveryKeys[state.recoveryProgress];
    if (key === wanted) {
      state.recoveryProgress++;
      if (state.recoveryProgress === state.recoveryKeys.length) {
        player.health = 55;
        state.neverGiveUp = 10;
        state.mode = "fight";
        state.knockdown = 0;
        state.flash = 0.25;
      }
    } else {
      state.recoveryProgress = 0;
    }
  }

  function punchBug() {
    if (state.mode !== "fight") return;
    for (let i = state.bugs.length - 1; i >= 0; i--) {
      const bug = state.bugs[i];
      if (Math.abs(bug.x - player.x) < 95 && bug.y > 330) {
        state.bugs.splice(i, 1);
        enemy.health = clamp(enemy.health - 3, 0, enemy.health);
        state.shake = 5;
        break;
      }
    }
  }

  function spawnBug() {
    state.bugs.push({
      x: enemy.x - 30 + Math.random() * 60,
      y: 350,
      speed: 18 + Math.random() * 12
    });
  }

  function triggerRandomEvent() {
    const event = Math.floor(Math.random() * 3);
    if (event === 0) {
      state.dark = 3;
      state.eventText = "LIGHTS OUT — 3 SECONDS";
    } else if (event === 1) {
      state.swapped = 5;
      state.eventText = "WARNING: CONTROLS SWAPPED";
    } else {
      state.speedUp = 6;
      state.eventText = "OPPONENT SPEED UP!";
    }
    state.eventTextTime = 2.2;
  }

  function update(dt) {
    if (state.mode === "knockdown") {
      state.knockdown -= dt;
      if (state.knockdown <= 0) endRound(false);
      return;
    }
    if (state.mode !== "fight") return;

    state.time -= dt;
    state.shake = Math.max(0, state.shake - dt * 28);
    state.flash = Math.max(0, state.flash - dt);
    state.glitch = Math.max(0, state.glitch - dt);
    state.counter = Math.max(0, state.counter - dt);
    state.counterText = Math.max(0, state.counterText - dt);
    state.neverGiveUp = Math.max(0, state.neverGiveUp - dt);
    state.dark = Math.max(0, state.dark - dt);
    state.swapped = Math.max(0, state.swapped - dt);
    state.speedUp = Math.max(0, state.speedUp - dt);
    state.eventTextTime = Math.max(0, state.eventTextTime - dt);
    player.hitFlash = Math.max(0, player.hitFlash - dt);
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    player.attackCooldown = Math.max(0, player.attackCooldown - dt);
    player.dodgeCooldown = Math.max(0, player.dodgeCooldown - dt);
    player.dodge = Math.max(0, player.dodge - dt);
    player.comboTimer = Math.max(0, player.comboTimer - dt);
    if (player.comboTimer <= 0) player.comboBuffer = [];

    player.stamina = clamp(player.stamina + upgrades.stamina * dt, 0, 100);
    player.block = !!keys.s;

    const leftKey = state.swapped > 0 ? "d" : "a";
    const rightKey = state.swapped > 0 ? "a" : "d";
    if (keys[leftKey]) {
      player.x -= 190 * dt;
      tutorialAdvance(0);
    }
    if (keys[rightKey]) {
      player.x += 190 * dt;
      tutorialAdvance(0);
    }
    player.x = clamp(player.x, 130, 470);

    if (player.attack) {
      player.attack.timer -= dt;
      const data = attacks[player.attack.type];
      if (player.attack.timer < data.duration * 0.55 && !player.attack.hit) {
        if (Math.abs(enemy.x - player.x) <= data.range) dealPlayerHit(player.attack.type);
      }
      if (player.attack.timer <= 0) player.attack = null;
    }

    enemy.attackCooldown -= dt;
    if (!enemy.windup && enemy.attackCooldown <= 0) {
      enemyChooseAttack();
      enemy.attackCooldown = (state.round === 5 ? 1.15 : 1.55) + Math.random() * 0.9;
    }
    if (enemy.windup) {
      enemy.windup.timer -= dt;
      if (enemy.windup.timer <= 0) {
        const type = enemy.windup.type;
        enemy.windup = null;
        enemy.attack = { type, timer: enemyAttacks[type].duration, hit: false };
        if (Math.abs(player.x - enemy.x) <= enemyAttacks[type].range) resolveEnemyHit(type);
      }
    }
    if (enemy.attack) {
      enemy.attack.timer -= dt;
      if (enemy.attack.timer <= 0) enemy.attack = null;
    }

    if (state.round === 3) {
      state.eventNext -= dt;
      if (state.eventNext <= 0) {
        triggerRandomEvent();
        state.eventNext = 8 + Math.random() * 4;
      }
    }

    if (state.round === 4) {
      state.bugNext -= dt;
      if (state.bugNext <= 0) {
        spawnBug();
        state.bugNext = 3.2 + Math.random() * 1.8;
      }
      for (let i = state.bugs.length - 1; i >= 0; i--) {
        const bug = state.bugs[i];
        bug.x += (player.x - bug.x) * bug.speed * dt * 0.012;
        bug.y += bug.speed * dt;
        if (bug.y > 440 && Math.abs(bug.x - player.x) < 100) {
          state.bugs.splice(i, 1);
          state.glitch = 0.7;
          state.flash = 0.18;
          player.health = clamp(player.health - 5, 0, 100);
          state.shake = 12;
        }
      }
    }

    if (state.time <= 0) endRound(player.health > 0 && enemy.health > 0 ? player.health >= enemy.health : false);
    else if (enemy.health <= 0) endRound(true);
    else if (player.health <= 0 && state.round !== 5) endRound(false);
  }

  function endRound(won) {
    if (state.mode !== "fight" && state.mode !== "knockdown") return;
    if (!won) {
      state.mode = "ended";
      state.result = `${roundNames[state.round - 1].toUpperCase()} WINS`;
      return;
    }
    state.mode = "corner";
    state.unlocked = state.round;
  }

  function chooseUpgrade(index) {
    if (state.mode !== "corner") return;
    if (index === 0) upgrades.power += 0.12;
    if (index === 1) upgrades.stamina += 4;
    if (index === 2) upgrades.block = Math.max(0.12, upgrades.block - 0.04);
    if (state.round >= 5) state.mode = "champion";
    else {
      state.round++;
      resetRound();
    }
  }

  function roundedRect(context, x, y, w, h, r) {
    context.beginPath();
    context.roundRect(x, y, w, h, r);
  }

  function drawBar(x, y, w, h, value, color, label) {
    ctx.fillStyle = "rgba(5,8,15,0.92)";
    roundedRect(ctx, x, y, w, h, 5); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 2;
    roundedRect(ctx, x, y, w, h, 5); ctx.stroke();
    ctx.fillStyle = color;
    roundedRect(ctx, x + 3, y + 3, Math.max(0, (w - 6) * clamp(value, 0, 100) / 100), h - 6, 3); ctx.fill();
    ctx.fillStyle = "#edf7ff";
    ctx.font = "800 12px system-ui";
    ctx.textAlign = "left";
    ctx.fillText(label, x, y - 8);
  }

  function drawFighter(fighter, isPlayer) {
    const lean = fighter.attack ? Math.sin((1 - fighter.attack.timer) * 10) * 18 : 0;
    const dodgeShift = isPlayer && fighter.dodge > 0 ? -32 : 0;
    ctx.save();
    ctx.translate(fighter.x + dodgeShift, fighter.y);
    if (fighter.hitFlash > 0) ctx.globalAlpha = 0.55 + fighter.hitFlash * 2;
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath(); ctx.ellipse(0, 92, 82, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#26344a"; ctx.lineWidth = 34; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-25, 45); ctx.lineTo(-38, 88); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(25, 45); ctx.lineTo(38, 88); ctx.stroke();
    ctx.fillStyle = isPlayer ? "#67e8f9" : "#ff4d8d";
    roundedRect(ctx, -48, -22, 96, 108, 28); ctx.fill();
    ctx.fillStyle = isPlayer ? "#1a6f7a" : "#8d284f";
    roundedRect(ctx, -40, 18, 80, 68, 20); ctx.fill();
    ctx.fillStyle = isPlayer ? "#ffd166" : "#d6b48a";
    ctx.beginPath(); ctx.arc(0, -62, 38, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#172033";
    ctx.beginPath(); ctx.arc(0, -76, 39, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = isPlayer ? "#67e8f9" : "#ff4d8d"; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.moveTo(-43, 0); ctx.lineTo(-75, 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(43, 0); ctx.lineTo(75, 34); ctx.stroke();
    if (fighter.block) {
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(-10, -42); ctx.lineTo(-70, -8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -42); ctx.lineTo(70, -8); ctx.stroke();
    } else if (fighter.attack) {
      ctx.strokeStyle = isPlayer ? "#67e8f9" : "#ff4d8d"; ctx.lineWidth = 20;
      const length = fighter.attack.type === "uppercut" ? 88 : 110;
      ctx.beginPath(); ctx.moveTo(isPlayer ? 28 : -28, -20);
      ctx.lineTo(isPlayer ? length + lean : -length - lean, fighter.attack.type === "uppercut" ? -68 : -18); ctx.stroke();
    }
    ctx.restore();
  }

  function drawRing() {
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, "#111a29"); gradient.addColorStop(0.72, "#172238"); gradient.addColorStop(1, "#080d16");
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(103,232,249,0.025)";
    for (let x = 0; x < W; x += 48) ctx.fillRect(x, 0, 1, H);
    for (let y = 0; y < H; y += 48) ctx.fillRect(0, y, W, 1);
    ctx.fillStyle = "#0b1019";
    ctx.beginPath(); ctx.moveTo(95, 305); ctx.lineTo(865, 305); ctx.lineTo(940, 500); ctx.lineTo(20, 500); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(103,232,249,0.28)"; ctx.lineWidth = 4; ctx.stroke();
  }

  function drawStart() {
    ctx.fillStyle = "#080c14"; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#67e8f9"; ctx.font = "800 18px system-ui"; ctx.fillText("ROUND 01  //  CAREER MODE", W / 2, 60);
    ctx.fillStyle = "#edf7ff"; ctx.font = "900 58px Georgia"; ctx.fillText("ALI MAMMADLI:", W / 2, 155);
    ctx.fillStyle = "#ffd166"; ctx.font = "900 72px Georgia"; ctx.fillText("CAREER FIGHT", W / 2, 225);
    ctx.fillStyle = "#aeb7c5"; ctx.font = "700 16px system-ui";
    ctx.fillText("A / D  MOVE   J  JAB   K  HOOK   L  UPPERCUT", W / 2, 278);
    ctx.fillText("S  BLOCK   SHIFT  DODGE   J-J-K  COMBO", W / 2, 308);
    ctx.fillStyle = "#67e8f9"; ctx.shadowColor = "#67e8f9"; ctx.shadowBlur = 20;
    roundedRect(ctx, 365, 400, 230, 66, 8); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = "#081019"; ctx.font = "900 24px system-ui"; ctx.fillText("START", W / 2, 442);
  }

  function drawHud() {
    drawBar(44, 48, 330, 22, player.health, "#67e8f9", "ALI MAMMADLI");
    drawBar(586, 48, 330, 22, enemy.health, "#ff4d8d", roundNames[state.round - 1].toUpperCase());
    ctx.fillStyle = "rgba(8,12,20,0.92)";
    roundedRect(ctx, 425, 36, 110, 48, 7); ctx.fill();
    ctx.textAlign = "center"; ctx.fillStyle = "#edf7ff"; ctx.font = "900 16px system-ui"; ctx.fillText(`ROUND ${state.round}`, 480, 55);
    ctx.fillStyle = "#ffd166"; ctx.font = "900 24px system-ui"; ctx.fillText(String(Math.ceil(state.time)).padStart(2, "0"), 480, 80);
    ctx.textAlign = "left"; ctx.fillStyle = "rgba(8,12,20,0.84)";
    roundedRect(ctx, 44, 92, 330, 16, 5); ctx.fill();
    ctx.fillStyle = player.stamina < 25 ? "#ff4d8d" : "#ffd166";
    roundedRect(ctx, 47, 95, 324 * player.stamina / 100, 10, 3); ctx.fill();
    ctx.fillStyle = "#b8c2d1"; ctx.font = "800 11px system-ui"; ctx.fillText(`STAMINA ${Math.ceil(player.stamina)}%`, 44, 124);

    if (state.round === 2) {
      ctx.textAlign = "center"; ctx.fillStyle = "#edf7ff"; ctx.font = "800 14px system-ui";
      ctx.fillText(`TEAMWORK: ${state.sequence.map(shortName).join("  ")}`, 480, 143);
      ctx.fillStyle = "rgba(8,12,20,0.92)"; roundedRect(ctx, 380, 158, 200, 14, 7); ctx.fill();
      ctx.fillStyle = "#67e8f9"; roundedRect(ctx, 383, 161, 194 * state.teammate / 100, 8, 4); ctx.fill();
      ctx.fillStyle = "#ffd166"; ctx.fillText(state.teammate >= 100 ? "T — TEAMMATE ASSIST!" : "FILL THE TEAMMATE METER", 480, 190);
    }
    if (state.round === 5 && state.neverGiveUp > 0) {
      ctx.textAlign = "center"; ctx.fillStyle = "#ffd166"; ctx.font = "900 24px system-ui";
      ctx.fillText(`NEVER GIVE UP! ${state.neverGiveUp.toFixed(1)}s`, 480, 145);
    }
  }

  function drawFight() {
    ctx.save();
    if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    drawRing();
    drawFighter(player, true);
    drawFighter(enemy, false);
    if (enemy.windup) {
      const data = enemyAttacks[enemy.windup.type];
      ctx.textAlign = "center"; ctx.fillStyle = data.color; ctx.font = "900 20px system-ui";
      ctx.fillText(`${enemy.windup.type.toUpperCase()} - GET READY!`, enemy.x, 215);
    }

    if (state.round === 4) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#8b95a5"; ctx.font = "800 13px system-ui"; ctx.fillText("PUNCH THE BUGS BEFORE THEY REACH YOU", 44, 145);
      for (const bug of state.bugs) {
        ctx.save(); ctx.translate(bug.x, bug.y); ctx.rotate(Math.sin(performance.now() * 0.01 + bug.x) * 0.2);
        ctx.fillStyle = "#d96dff"; ctx.beginPath(); ctx.ellipse(0, 0, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#d96dff"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(-18, -12); ctx.moveTo(8, -4); ctx.lineTo(18, -12); ctx.stroke();
        ctx.restore();
      }
    }

    drawHud();
    if (state.round === 1) drawTutorial();
    if (state.eventTextTime > 0 && state.round === 3) {
      ctx.textAlign = "center"; ctx.fillStyle = "#ff4d8d"; ctx.font = "900 24px system-ui";
      ctx.fillText(state.eventText, W / 2, 220);
    }
    if (state.counterText > 0) {
      ctx.textAlign = "center"; ctx.fillStyle = "#ffd166"; ctx.font = "900 42px system-ui";
      ctx.fillText("COUNTER!", W / 2, 185);
    }
    ctx.restore();

    if (state.dark > 0) {
      ctx.fillStyle = "rgba(0,0,0,0.93)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#aeb7c5"; ctx.textAlign = "center"; ctx.font = "900 28px system-ui";
      ctx.fillText("LIGHTS OUT", W / 2, H / 2);
    }
    if (state.swapped > 0) {
      ctx.fillStyle = "rgba(255,77,141,0.09)"; ctx.fillRect(0, 0, W, H);
    }
    if (state.glitch > 0) {
      ctx.fillStyle = "rgba(255,77,141,0.28)";
      for (let i = 0; i < 12; i++) ctx.fillRect(Math.random() * W, Math.random() * H, 40 + Math.random() * 180, 3 + Math.random() * 8);
    }
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${state.flash * 3})`; ctx.fillRect(0, 0, W, H);
    }
  }

  function drawTutorial() {
    const tips = [
      "TIP 1: Press A / D or use the touch arrows to move.",
      "TIP 2: Press J to jab.",
      "TIP 3: Watch the tell, then press SHIFT to dodge.",
      "TIP 4: Press S to block.",
      "TIP 5: Try J - J - K for a combo!"
    ];
    ctx.textAlign = "center"; ctx.fillStyle = "rgba(8,12,20,0.92)";
    roundedRect(ctx, 215, 446, 530, 52, 8); ctx.fill();
    ctx.fillStyle = "#67e8f9"; ctx.font = "800 16px system-ui";
    ctx.fillText(tips[Math.min(tutorialProgress, tips.length - 1)], W / 2, 478);
  }

  function drawKnockdown() {
    drawFight();
    ctx.fillStyle = "rgba(5,8,15,0.84)"; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center"; ctx.fillStyle = "#ff4d8d"; ctx.font = "900 74px Georgia";
    ctx.fillText(String(Math.ceil(state.knockdown)), W / 2, 145);
    ctx.fillStyle = "#edf7ff"; ctx.font = "900 30px system-ui"; ctx.fillText("KNOCKDOWN!", W / 2, 195);
    ctx.fillStyle = "#ffd166"; ctx.font = "800 19px system-ui";
    ctx.fillText(`KEY SEQUENCE: ${state.recoveryKeys.map((key, i) => i < state.recoveryProgress ? `[${key}]` : key).join(" ")}`, W / 2, 250);
  }

  function drawEnded() {
    ctx.fillStyle = "#080c14"; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center"; ctx.fillStyle = "#edf7ff"; ctx.font = "900 48px Georgia";
    ctx.fillText(state.result, W / 2, 190);
    ctx.fillStyle = "#aeb7c5"; ctx.font = "800 18px system-ui";
    ctx.fillText("Retry this round and come back stronger.", W / 2, 240);
    ctx.fillStyle = "#67e8f9"; roundedRect(ctx, 365, 420, 230, 66, 8); ctx.fill();
    ctx.fillStyle = "#081019"; ctx.font = "900 24px system-ui"; ctx.fillText("RETRY ROUND", W / 2, 462);
  }

  function drawCorner() {
    ctx.fillStyle = "#080c14"; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center"; ctx.fillStyle = "#67e8f9"; ctx.font = "800 16px system-ui";
    ctx.fillText(`CORNER — ROUND ${state.round} COMPLETE`, W / 2, 48);
    ctx.fillStyle = "#edf7ff"; ctx.font = "900 30px Georgia";
    ctx.fillText("STORY CARD UNLOCKED", W / 2, 90);
    ctx.fillStyle = "#101827"; roundedRect(ctx, 260, 112, 440, 118, 10); ctx.fill();
    ctx.strokeStyle = "#67e8f9"; ctx.stroke();
    ctx.fillStyle = "#ffd166"; ctx.font = "900 13px system-ui"; ctx.fillText(`CARD ${state.round} / 5`, W / 2, 140);
    ctx.fillStyle = "#edf7ff"; ctx.font = "700 16px system-ui";
    const text = cards[state.round - 1];
    const words = text.split(" ");
    let line = "", lines = [], y = 168;
    for (const word of words) {
      if (ctx.measureText(`${line} ${word}`).width > 390) { lines.push(line); line = word; }
      else line += ` ${word}`;
    }
    lines.push(line);
    lines.forEach((item, i) => ctx.fillText(item.trim(), W / 2, y + i * 23));

    if (state.round === 4) {
      ctx.fillStyle = "#67e8f9"; ctx.font = "800 14px system-ui"; ctx.fillText("OPEN PROJECTS →", W / 2, 215);
    }
    ctx.fillStyle = "#aeb7c5"; ctx.font = "800 16px system-ui";
    ctx.fillText("CHOOSE ONE UPGRADE", W / 2, 272);
    const options = [
      ["+POWER", "+12% hit damage"],
      ["FASTER STAMINA", "+4 stamina/sec"],
      ["FASTER BLOCK", "Take less damage"]
    ];
    options.forEach((option, i) => {
      const x = 100 + i * 280;
      ctx.fillStyle = "#101827"; roundedRect(ctx, x, 310, 240, 150, 8); ctx.fill();
      ctx.strokeStyle = i === state.cornerChoice ? "#ffd166" : "rgba(103,232,249,0.25)";
      ctx.stroke();
      ctx.fillStyle = "#67e8f9"; ctx.font = "900 20px system-ui"; ctx.fillText(option[0], x + 120, 352);
      ctx.fillStyle = "#edf7ff"; ctx.font = "700 14px system-ui"; ctx.fillText(option[1], x + 120, 392);
      ctx.fillStyle = "#ffd166"; ctx.font = "800 12px system-ui"; ctx.fillText("SELECT", x + 120, 432);
    });
  }

  function drawChampion() {
    ctx.fillStyle = "#080c14"; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center"; ctx.fillStyle = "#ffd166"; ctx.font = "900 72px Georgia";
    ctx.fillText("CHAMPION", W / 2, 95);
    ctx.fillStyle = "#67e8f9"; ctx.font = "800 14px system-ui";
    ctx.fillText("CAREER STORY — 5 CARDS", W / 2, 125);
    cards.forEach((card, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = col === 0 ? 120 : col === 1 ? 360 : 600;
      const y = 155 + row * 150;
      ctx.fillStyle = "#101827"; roundedRect(ctx, x, y, 240, 125, 8); ctx.fill();
      ctx.strokeStyle = "rgba(103,232,249,0.25)"; ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.font = "900 12px system-ui"; ctx.fillText(`CARD ${i + 1}`, x + 120, y + 24);
      ctx.fillStyle = "#edf7ff"; ctx.font = "700 12px system-ui";
      const words = card.split(" "); let line = "", lines = [];
      for (const word of words) {
        if (ctx.measureText(`${line} ${word}`).width > 210) { lines.push(line); line = word; }
        else line += ` ${word}`;
      }
      lines.push(line);
      lines.slice(0, 4).forEach((item, lineIndex) => ctx.fillText(item.trim(), x + 120, y + 50 + lineIndex * 16));
    });
  }

  function render() {
    ctx.clearRect(0, 0, W, H); ctx.textAlign = "left";
    if (state.mode === "start") drawStart();
    else if (state.mode === "fight") drawFight();
    else if (state.mode === "knockdown") drawKnockdown();
    else if (state.mode === "corner") drawCorner();
    else if (state.mode === "champion") drawChampion();
    else drawEnded();
  }

  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.034);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  canvas.addEventListener("pointerdown", (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * W / rect.width;
    const y = (event.clientY - rect.top) * H / rect.height;
    if (state.mode === "start" && x > 365 && x < 595 && y > 400 && y < 466) startGame();
    if (state.mode === "ended" && x > 365 && x < 595 && y > 420 && y < 486) resetRound();
    if (state.mode === "corner") {
      for (let i = 0; i < 3; i++) {
        const boxX = 100 + i * 280;
        if (x > boxX && x < boxX + 240 && y > 310 && y < 460) chooseUpgrade(i);
      }
      if (state.round === 4 && x > 350 && x < 610 && y > 198 && y < 218) {
        window.location.href = "projects.html";
      }
    }
  });

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["a", "d", "s", "j", "k", "l", "shift", "t", "arrowleft", "arrowright"].includes(key)) event.preventDefault();
    keys[key] = true;
    if (event.repeat) return;
    const normalized = key === "shift" ? "shift" : key;
    if (state.mode === "knockdown") {
      if (normalized === "j") recoveryKey("J");
      if (normalized === "k") recoveryKey("K");
      if (normalized === "l") recoveryKey("L");
      return;
    }
    if (normalized === "j") playerAttack("jab");
    if (normalized === "k") playerAttack("hook");
    if (normalized === "l") playerAttack("uppercut");
    if (normalized === "shift") dodge();
    if (normalized === "t") teammateAssist();
  });
  window.addEventListener("keyup", (event) => {
    keys[event.key.toLowerCase()] = false;
  });

  document.querySelectorAll("[data-action]").forEach((button) => {
    const action = button.dataset.action;
    const press = (event) => {
      event.preventDefault(); button.classList.add("pressed");
      if (action === "left") keys.a = true;
      if (action === "right") keys.d = true;
      if (action === "block") keys.s = true;
      if (action === "jab") playerAttack("jab");
      if (action === "hook") playerAttack("hook");
      if (action === "uppercut") playerAttack("uppercut");
      if (action === "dodge") dodge();
      if (action === "assist") teammateAssist();
      if (action === "jab" || action === "hook" || action === "uppercut") {
        if (state.mode === "knockdown") recoveryKey(action === "jab" ? "J" : action === "hook" ? "K" : "L");
      }
    };
    const release = (event) => {
      event.preventDefault(); button.classList.remove("pressed");
      if (action === "left") keys.a = false;
      if (action === "right") keys.d = false;
      if (action === "block") keys.s = false;
    };
    button.addEventListener("pointerdown", press);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointerleave", release);
    button.addEventListener("pointercancel", release);
  });

  requestAnimationFrame(loop);
})();
