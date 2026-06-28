let ctx = null;
let ambience = null;
let heartbeatTimer = null;

function ensureAudio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
}

function beep(freq, duration, type = "sine", gainValue = 0.05) {
  ensureAudio();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = gainValue;
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  osc.stop(ctx.currentTime + duration);
}

export function playCinematicTone(name) {
  if (name === "button") {
    beep(520, .08, "sine", .04);
    setTimeout(() => beep(780, .08, "sine", .03), 80);
  }
  if (name === "floor") beep(180, .18, "triangle", .035);
  if (name === "broadcast") beep(260, .06, "triangle", .025);
  if (name === "danger") {
    beep(110, .16, "sawtooth", .055);
    setTimeout(() => beep(80, .20, "sawtooth", .04), 130);
  }
  if (name === "scan") {
    beep(420, .08, "sine", .04);
    setTimeout(() => beep(620, .08, "sine", .04), 100);
    setTimeout(() => beep(820, .08, "sine", .04), 200);
  }
  if (name === "rule") beep(340, .08, "square", .022);
  if (name === "shock") {
    beep(70, .22, "sawtooth", .08);
    setTimeout(() => beep(55, .3, "sawtooth", .05), 160);
  }
}

export function playSound(name) {
  if (name === "ding") {
    beep(880, 0.12, "sine", 0.06);
    setTimeout(() => beep(1170, 0.16, "sine", 0.04), 120);
  }
  if (name === "door") beep(120, 0.25, "sawtooth", 0.025);
  if (name === "step") {
    beep(90, 0.08, "square", 0.03);
    setTimeout(() => beep(80, 0.08, "square", 0.025), 180);
    setTimeout(() => beep(90, 0.08, "square", 0.03), 340);
  }
  if (name === "heartbeat") {
    beep(65, 0.10, "sine", 0.05);
    setTimeout(() => beep(55, 0.14, "sine", 0.04), 180);
  }
  if (name === "safe") {
    beep(520, 0.12, "sine", 0.04);
    setTimeout(() => beep(650, 0.2, "sine", 0.04), 130);
  }
  if (name === "fail") {
    beep(120, 0.25, "sawtooth", 0.07);
    setTimeout(() => beep(80, 0.35, "sawtooth", 0.06), 220);
  }
}

export function startAmbience() {
  ensureAudio();
  if (ambience) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = 47;
  gain.gain.value = 0.015;
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  ambience = { osc, gain };
}

export function stopAmbience() {
  if (!ambience || !ctx) return;
  ambience.gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
  ambience.osc.stop(ctx.currentTime + 0.45);
  ambience = null;
}

export function startHeartbeat() {
  ensureAudio();
  if (heartbeatTimer) return;
  heartbeatTimer = setInterval(() => {
    playSound("heartbeat");
  }, 900);
}

export function stopHeartbeat() {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
}
