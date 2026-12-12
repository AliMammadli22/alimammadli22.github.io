(() => {
  const canvas = document.getElementById("fight-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;

  const keys = {};
  const state = {
    mode: "start",
    time: 60,
    startedAt: 0,
    shake: 0,
    flash: 0,
    counter: 0,
    counterText: 0,
    combo: 0,
    comboText: 0,
    specialText: 0,
    tip: 0,
    tutorialProgress: 0,
    result: ""
  };

  const player = {
    x: 285, y: 397, health: 100, stamina: 100,
    facing: 1, block: false, dodge: 0, dodgeCooldown: 0,
    attack: null, attackCooldown: 0, comboBuffer: [], comboTimer: 0,
    hitFlash: 0
  };
  const enemy = {
    x: 675, y: 397, health: 100, stamina: 100,
    facing: -1, attack: null, attackCooldown: 1.2,
    windup: null, activeTimer: 0, hitFlash: 0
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

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

  function resetGame() {
    state.mode = "fight";
    state.time = 60;
    state.shake = 0;
    state.flash = 0;
    state.counter = 0;
    state.counterText = 0;
    state.combo = 0;
    state.comboText = 0;
    state.specialText = 0;
    state.tip = 0;
    state.tutorialProgress = 0;
    state.result = "";
    player.x = 285; player.health = 100; player.stamina = 100;
    player.block = false; player.dodge = 0; player.dodgeCooldown = 0;
    player.attack = null; player.attackCooldown = 0;
    player.comboBuffer = []; player.comboTimer = 0; player.hitFlash = 0;
    enemy.x = 675; enemy.health = 100; enemy.attack = null;
    enemy.windup = null; enemy.activeTimer = 0; enemy.attackCooldown = 1.2;
    enemy.hitFlash = 0;
  }

  function startOrAttackFromCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (W / rect.width);
    const y = (event.clientY - rect.top) * (H / rect.height);
    if (state.mode === "start") {
      if (x > 365 && x < 595 && y > 400 && y < 466) resetGame();
    } else if (state.mode === "ended") {
      if (x > 365 && x < 595 && y > 420 && y < 486) resetGame();
    }
  }
  canvas.addEventListener("pointerdown", startOrAttackFromCanvas);

  function playerAttack(type) {
    if (state.mode !== "fight" || player.attackCooldown > 0 || player.attack) return;
    const data = attacks[type];
    if (player.stamina < data.stamina) return;
    player.stamina -= data.stamina;
    player.attack = { type, timer: data.duration, hit: false };
    player.attackCooldown = data.cooldown;
    state.comboText = Math.max(0, state.comboText - 0.2);

    player.comboBuffer.push(type);
    if (player.comboTimer <= 0) player.comboBuffer = [type];
    player.comboTimer = 1.1;
    if (player.comboBuffer.length > 3) player.comboBuffer.shift();
    const sequence = player.comboBuffer.join("-");
    if (sequence.endsWith("jab-jab-hook")) {
      state.specialText = 1.2;
      state.combo++;
      state.comboText = 1.4;
      player.comboBuffer = [];
      dealPlayerHit("jab-jab-hook", 18);
      player.attack = { type: "hook", timer: 0.48, hit: true };
      tutorialAdvance(4);
    } else if (Math.abs(enemy.x - player.x) <= data.range) {
      dealPlayerHit(type);
    }

    if (type === "jab") tutorialAdvance(1);
    if (type === "hook") tutorialAdvance(3);
  }

  function dealPlayerHit(type, specialDamage) {
    if (player.attack && player.attack.hit) return;
    const data = type === "jab-jab-hook" ? null : attacks[type];
    let damage = specialDamage || data.damage;
    if (state.counter > 0) {
      damage *= 2;
      state.counterText = 1;
      state.counter = 0;
    }
    enemy.health = clamp(enemy.health - damage, 0, 100);
    enemy.hitFlash = 0.16;
    state.shake = 7;
    state.flash = 0.08;
    state.combo++;
    state.comboText = 1.4;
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
    enemy.windup = { type, timer: enemyAttacks[type].windup };
  }

  function tutorialAdvance(step) {
    if (state.tutorialProgress === step) {
      state.tutorialProgress++;
      state.tip = 3.5;
    }
  }

  function update(dt) {
    if (state.mode !== "fight") return;

    state.time -= dt;
    if (state.time <= 0) {
      state.time = 0;
      endRound();
    }
    if (enemy.health <= 0) endRound();
    if (player.health <= 0) endRound();

    state.shake = Math.max(0, state.shake - dt * 28);
    state.flash = Math.max(0, state.flash - dt);
    state.counter = Math.max(0, state.counter - dt);
    state.counterText = Math.max(0, state.counterText - dt);
    state.comboText = Math.max(0, state.comboText - dt);
    state.specialText = Math.max(0, state.specialText - dt);
    state.tip = Math.max(0, state.tip - dt);
    player.hitFlash = Math.max(0, player.hitFlash - dt);
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    player.attackCooldown = Math.max(0, player.attackCooldown - dt);
    player.dodgeCooldown = Math.max(0, player.dodgeCooldown - dt);
    player.dodge = Math.max(0, player.dodge - dt);
    player.comboTimer = Math.max(0, player.comboTimer - dt);
    if (player.comboTimer <= 0) player.comboBuffer = [];

    player.stamina = clamp(player.stamina + 15 * dt, 0, 100);
    enemy.stamina = clamp(enemy.stamina + 12 * dt, 0, 100);
    player.block = !!keys.s;

    const speed = 190;
    if (keys.a) {
      player.x -= speed * dt;
      tutorialAdvance(0);
    }
    if (keys.d) {
      player.x += speed * dt;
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
      enemy.attackCooldown = 1.8 + Math.random() * 1.2;
    }

    if (enemy.windup) {
      enemy.windup.timer -= dt;
      if (enemy.windup.timer <= 0) {
        const type = enemy.windup.type;
        enemy.windup = null;
        enemy.attack = { type, timer: enemyAttacks[type].duration, hit: false };
        if (Math.abs(player.x - enemy.x) <= enemyAttacks[type].range) {
          resolveEnemyHit(type);
        }
      }
    }

    if (enemy.attack) {
      enemy.attack.timer -= dt;
      if (enemy.attack.timer <= 0) enemy.attack = null;
    }

    if (player.dodge <= 0 && state.counter > 0) {
      // Counter window remains active briefly after a successful dodge.
    }
  }

  function resolveEnemyHit(type) {
    if (enemy.attack && enemy.attack.hit) return;
    if (player.dodge > 0) {
      state.counter = 1.1;
      state.counterText = 1.1;
      enemy.attack.hit = true;
      state.shake = 3;
      tutorialAdvance(2);
      return;
    }
    const data = enemyAttacks[type];
    let damage = data.damage;
    if (player.block) {
      damage = Math.ceil(damage * 0.28);
      tutorialAdvance(3);
    }
    player.health = clamp(player.health - damage, 0, 100);
    player.hitFlash = 0.18;
    state.shake = 9;
    state.flash = 0.12;
    if (enemy.attack) enemy.attack.hit = true;
  }

  function endRound() {
    if (state.mode !== "fight") return;
    state.mode = "ended";
    if (enemy.health <= 0) state.result = "ROUND 1 WIN";
    else if (player.health <= 0) state.result = "FIRST SEMESTER WINS";
    else state.result = enemy.health < player.health ? "ROUND 1 WIN" : "FIRST SEMESTER WINS";
  }

  function roundedRect(context, x, y, w, h, r) {
    context.beginPath();
    context.roundRect(x, y, w, h, r);
  }

  function drawBar(context, x, y, w, h, value, color, label) {
    context.fillStyle = "rgba(5, 8, 15, 0.92)";
    roundedRect(context, x, y, w, h, 5); context.fill();
    context.strokeStyle = "rgba(255,255,255,0.18)";
    context.lineWidth = 2;
    roundedRect(context, x, y, w, h, 5); context.stroke();
    context.fillStyle = color;
    roundedRect(context, x + 3, y + 3, Math.max(0, (w - 6) * value / 100), h - 6, 3); context.fill();
    context.fillStyle = "#edf7ff";
    context.font = "800 12px system-ui";
    context.fillText(label, x, y - 8);
  }

  function drawFighter(fighter, isPlayer) {
    const lean = fighter.attack ? Math.sin((1 - fighter.attack.timer) * 10) * 18 : 0;
    const dodgeShift = isPlayer && fighter.dodge > 0 ? -32 : 0;
    const x = fighter.x + dodgeShift;
    const y = fighter.y;
    ctx.save();
    ctx.translate(x, y);

    if (fighter.hitFlash > 0) ctx.globalAlpha = 0.55 + fighter.hitFlash * 2;

    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 92, 82, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#26344a";
    ctx.lineWidth = 34;
    ctx.lineCap = "round";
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

    ctx.strokeStyle = isPlayer ? "#67e8f9" : "#ff4d8d";
    ctx.lineWidth = 18;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-43, 0); ctx.lineTo(-75, 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(43, 0); ctx.lineTo(75, 34); ctx.stroke();

    if (fighter.block) {
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(-10, -42); ctx.lineTo(-70, -8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -42); ctx.lineTo(70, -8); ctx.stroke();
    } else if (fighter.attack) {
      const punchLength = fighter.attack.type === "uppercut" ? 88 : 110;
      ctx.strokeStyle = isPlayer ? "#67e8f9" : "#ff4d8d";
      ctx.lineWidth = 20;
      ctx.beginPath();
      ctx.moveTo(isPlayer ? 28 : -28, -20);
      ctx.lineTo(isPlayer ? punchLength + lean : -punchLength - lean, fighter.attack.type === "uppercut" ? -68 : -18);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRing() {
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, "#111a29");
    gradient.addColorStop(0.72, "#172238");
    gradient.addColorStop(1, "#080d16");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(103,232,249,0.025)";
    for (let x = 0; x < W; x += 48) ctx.fillRect(x, 0, 1, H);
    for (let y = 0; y < H; y += 48) ctx.fillRect(0, y, W, 1);

    ctx.fillStyle = "#0b1019";
    ctx.beginPath();
    ctx.moveTo(95, 305); ctx.lineTo(865, 305); ctx.lineTo(940, 500); ctx.lineTo(20, 500); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(103,232,249,0.28)";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.strokeStyle = "#ff4d8d";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(95, 305); ctx.lineTo(865, 305); ctx.stroke();
    ctx.strokeStyle = "#67e8f9";
    ctx.beginPath(); ctx.moveTo(95, 345); ctx.lineTo(865, 345); ctx.stroke();

    ctx.fillStyle = "rgba(103,232,249,0.06)";
    ctx.fillRect(95, 305, 770, 195);
  }

  function drawStart() {
    ctx.fillStyle = "#080c14";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(103,232,249,0.05)";
    ctx.fillRect(0, 0, W, 54);
    ctx.fillStyle = "#67e8f9";
    ctx.font = "800 18px system-ui";
    ctx.textAlign = "left";
    ctx.fillText("ROUND 01  //  CAREER MODE", 52, 38);

    ctx.textAlign = "center";
    ctx.fillStyle = "#edf7ff";
    ctx.font = "900 58px Georgia";
    ctx.fillText("ALI MAMMADLI:", W / 2, 155);
    ctx.fillStyle = "#ffd166";
    ctx.font = "900 72px Georgia";
    ctx.fillText("CAREER FIGHT", W / 2, 225);

    ctx.fillStyle = "#aeb7c5";
    ctx.font = "700 17px system-ui";
    ctx.fillText("A / D  MOVE     J  JAB     K  HOOK     L  UPPERCUT", W / 2, 275);
    ctx.fillText("S  BLOCK     SHIFT  DODGE     J-J-K  SPECIAL COMBO", W / 2, 305);

    ctx.fillStyle = "#67e8f9";
    ctx.shadowColor = "#67e8f9";
    ctx.shadowBlur = 20;
    roundedRect(ctx, 365, 400, 230, 66, 8); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#081019";
    ctx.font = "900 24px system-ui";
    ctx.fillText("START", W / 2, 442);
  }

  function drawHud() {
    drawBar(ctx, 44, 48, 330, 22, player.health, "#67e8f9", "ALI MAMMADLI");
    drawBar(ctx, 586, 48, 330, 22, enemy.health, "#ff4d8d", "FIRST SEMESTER");
    ctx.fillStyle = "rgba(8,12,20,0.92)";
    roundedRect(ctx, 425, 36, 110, 48, 7); ctx.fill();
    ctx.fillStyle = "#edf7ff";
    ctx.textAlign = "center";
    ctx.font = "900 16px system-ui";
    ctx.fillText("ROUND 1", 480, 55);
    ctx.fillStyle = "#ffd166";
    ctx.font = "900 24px system-ui";
    ctx.fillText(String(Math.ceil(state.time)).padStart(2, "0"), 480, 80);

    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(8,12,20,0.84)";
    roundedRect(ctx, 44, 92, 330, 16, 5); ctx.fill();
    ctx.fillStyle = player.stamina < 25 ? "#ff4d8d" : "#ffd166";
    roundedRect(ctx, 47, 95, 324 * player.stamina / 100, 10, 3); ctx.fill();
    ctx.fillStyle = "#b8c2d1";
    ctx.font = "800 11px system-ui";
    ctx.fillText(`STAMINA  ${Math.ceil(player.stamina)}%`, 44, 124);

    if (state.comboText > 0) {
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffd166";
      ctx.font = "900 22px system-ui";
      ctx.fillText(`${state.combo} HIT COMBO`, 480, 137);
    }
  }

  function tutorialTip() {
    const tips = [
      "TIP 1: Press A / D or use the touch arrows to move.",
      "TIP 2: Press J to jab. Repeated jabs build pressure.",
      "TIP 3: Watch the tell, then press SHIFT to dodge.",
      "TIP 4: Press S to block when the opponent winds up.",
      "TIP 5: Try J - J - K for a special combo!"
    ];
    let index = state.tutorialProgress;
    if (index > 4) index = 4;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(8,12,20,0.92)";
    roundedRect(ctx, 215, 446, 530, 52, 8); ctx.fill();
    ctx.strokeStyle = "rgba(103,232,249,0.25)";
    ctx.stroke();
    ctx.fillStyle = "#67e8f9";
    ctx.font = "800 16px system-ui";
    ctx.fillText(tips[index], 480, 478);
  }

  function drawFight() {
    ctx.save();
    if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    drawRing();
    drawFighter(player, true);
    drawFighter(enemy, false);

    if (enemy.windup) {
      const data = enemyAttacks[enemy.windup.type];
      ctx.textAlign = "center";
      ctx.fillStyle = data.color;
      ctx.font = "900 20px system-ui";
      ctx.fillText(`${enemy.windup.type.toUpperCase()} - GET READY!`, enemy.x, 215);
      ctx.strokeStyle = data.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(enemy.x, 264, 38, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - enemy.windup.timer / data.windup));
      ctx.stroke();
    }

    drawHud();
    tutorialTip();

    if (state.counterText > 0) {
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffd166";
      ctx.font = "900 42px system-ui";
      ctx.shadowColor = "#ffd166";
      ctx.shadowBlur = 18;
      ctx.fillText("COUNTER!", 480, 185);
      ctx.shadowBlur = 0;
    }
    if (state.specialText > 0) {
      ctx.textAlign = "center";
      ctx.fillStyle = "#ff4d8d";
      ctx.font = "900 28px system-ui";
      ctx.fillText("CAREER COMBO!", 480, 230);
    }

    ctx.restore();
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${state.flash * 3})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawEnded() {
    drawFight();
    ctx.fillStyle = "rgba(5,8,15,0.82)";
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#edf7ff";
    ctx.font = "900 52px Georgia";
    ctx.fillText(state.result, W / 2, 210);
    ctx.fillStyle = "#67e8f9";
    ctx.font = "800 18px system-ui";
    ctx.fillText(state.result.includes("WIN") ? "Good work. Round 1 is complete." : "Keep moving, block the tells, and try again.", W / 2, 250);
    ctx.fillStyle = "#67e8f9";
    roundedRect(ctx, 365, 420, 230, 66, 8); ctx.fill();
    ctx.fillStyle = "#081019";
    ctx.font = "900 24px system-ui";
    ctx.fillText("FIGHT AGAIN", W / 2, 462);
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = "left";
    if (state.mode === "start") drawStart();
    else if (state.mode === "fight") drawFight();
    else drawEnded();
  }

  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.034);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["a", "d", "s", "j", "k", "l", "shift"].includes(key)) event.preventDefault();
    keys[key] = true;
    if (event.repeat) return;
    if (key === "j") playerAttack("jab");
    if (key === "k") playerAttack("hook");
    if (key === "l") playerAttack("uppercut");
    if (key === "shift") dodge();
  });
  window.addEventListener("keyup", (event) => {
    keys[event.key.toLowerCase()] = false;
  });

  document.querySelectorAll("[data-action]").forEach((button) => {
    const action = button.dataset.action;
    const press = (event) => {
      event.preventDefault();
      button.classList.add("pressed");
      if (action === "left") keys.a = true;
      if (action === "right") keys.d = true;
      if (action === "block") keys.s = true;
      if (action === "jab") playerAttack("jab");
      if (action === "hook") playerAttack("hook");
      if (action === "uppercut") playerAttack("uppercut");
      if (action === "dodge") dodge();
    };
    const release = (event) => {
      event.preventDefault();
      button.classList.remove("pressed");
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
