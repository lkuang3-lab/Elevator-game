import { GameEngine } from "./engine/engine.js";
import { chooseAI, memorySummary, resetMemory, saveRound } from "./ai/ai.js";
import { playSound, startAmbience, stopAmbience, playCinematicTone, startHeartbeat, stopHeartbeat } from "./audio/audio.js";
import { renderFrame, addEvent, clearTimeline, setMeters, showResult, renderMemory } from "./ui/render.js";
import { playReplay } from "./replay/replay.js";

const $ = (id) => document.getElementById(id);
let lastReplay = null;
let cinemaStep = 0;
let cinemaLocked = false;

const steps = [
  { text: "电梯正在上升。", action: "black" },
  { text: "你和一个陌生人站在同一个电梯里。", action: "showElevator" },
  { text: "你们互不认识。", action: "showPeople" },
  { text: "陌生人按下了 17 楼。", action: "press17" },
  { text: "你按下了 19 楼。", action: "press19" },
  { text: "19 楼是这栋楼的顶层。", action: "topFloor" },
  { text: "突然，电梯猛烈抖动。", action: "shake" },
  { text: "检测到异常。", action: "error" },
  { text: "空间已锁定。", action: "lock" },
  { text: "系统接管完成。", action: "system" },
  { text: "欢迎进入：十九层追逐博弈。", action: "title" },
  { text: "本轮游戏，仅允许一名参与者存活。", action: "heartbeat", danger: true },
  { text: "参与者身份随机分配完成。", action: "scan" },
  { text: "你：逃逸者。", action: "you" },
  { text: "陌生人：追击者。", action: "him" },
  { text: "身份已经锁定。", action: "locked" },
  { text: "本局不存在弃权。", action: "none" },
  { text: "不存在合作。", action: "none" },
  { text: "不存在平局。", action: "none" },
  { text: "游戏结束时，仅有胜者。", action: "none" },
  { text: "败者将立即终止生命。", action: "redBlack", danger: true },
  { text: "参与者必须完成自己的身份目标。", action: "none" },
  { text: "追击者必须追击。", action: "none" },
  { text: "逃逸者必须逃逸。", action: "none" },
  { text: "追击者拥有与你完全相同的智力。", action: "none" },
  { text: "他不会随机行动。", action: "none" },
  { text: "他会预测你。", action: "none" },
  { text: "而你，也必须预测他。", action: "none" },
  { text: "规则载入：19 楼无法取消。", action: "rule" },
  { text: "规则载入：逃逸者可以追加 17 楼或 18 楼停靠。", action: "rule" },
  { text: "规则载入：每一次停靠，电梯门都会打开。", action: "rule" },
  { text: "规则载入：追击者无法从外部叫停电梯。", action: "rule" },
  { text: "规则载入：17 楼或 18 楼开门后，逃逸者可以离开电梯，但离开后不再受电梯保护。", action: "rule" },
  { text: "十五秒准备时间。", action: "prepare" },
  { text: "17 楼。", action: "arrive17" },
  { text: "追击者离场。", action: "pursuerLeaves" },
  { text: "门即将关闭。", action: "doorClosing" },
  { text: "追击权限已开放。", action: "permission", danger: true },
  { text: "最后一秒，追击者开始向楼梯冲刺。", action: "sprint", danger: true },
  { text: "这不是逃跑。这是一场预测。", action: "finalBlack" },
  { text: "逃逸者行动开始。", action: "enter" }
];

function setText(text, danger = false) {
  const target = $("broadcastText");
  target.textContent = text;
  target.classList.toggle("danger", danger);
  playCinematicTone(danger ? "danger" : "broadcast");
}

function advanceCinema() {
  if (cinemaLocked) return;

  if (cinemaStep >= steps.length) {
    enterGame();
    return;
  }

  const step = steps[cinemaStep];
  setText(step.text, step.danger);
  runCinemaAction(step.action);
  cinemaStep += 1;
}

function runCinemaAction(action) {
  const black = $("blackout");
  const elevator = $("cinemaElevator");
  const left = $("cinemaDoorLeft");
  const right = $("cinemaDoorRight");
  const floor = $("systemFloor");
  const escapee = $("escapeeSilhouette");
  const pursuer = $("pursuerSilhouette");
  const scan = $("identityScan");

  if (action === "black") {
    startAmbience();
    black.classList.add("active");
  }

  if (action === "showElevator") {
    black.classList.remove("active");
  }

  if (action === "showPeople") {
    escapee.classList.add("visible");
    pursuer.classList.add("visible");
  }

  if (action === "press17") {
    $("btn17").classList.add("lit");
    floor.textContent = "17";
    playCinematicTone("button");
  }

  if (action === "press19") {
    $("btn19").classList.add("lit");
    playCinematicTone("button");
  }

  if (action === "shake") {
    elevator.classList.add("shake");
    playCinematicTone("shock");
  }

  if (action === "error") {
    floor.textContent = "ERR";
  }

  if (action === "lock") {
    black.classList.add("active");
  }

  if (action === "system") {
    black.classList.remove("active");
    elevator.classList.remove("shake");
  }

  if (action === "heartbeat") {
    startHeartbeat();
  }

  if (action === "scan") {
    scan.classList.add("show");
    playCinematicTone("scan");
  }

  if (action === "you" || action === "him") {
    scan.classList.add("show");
  }

  if (action === "locked") {
    scan.classList.remove("show");
  }

  if (action === "redBlack") {
    black.classList.add("active");
    setTimeout(() => black.classList.remove("active"), 450);
  }

  if (action === "rule") {
    playCinematicTone("rule");
  }

  if (action === "arrive17") {
    floor.textContent = "17";
    stopHeartbeat();
    playSound("ding");
    left.classList.add("open");
    right.classList.add("open");
  }

  if (action === "pursuerLeaves") {
    pursuer.classList.add("exit");
  }

  if (action === "doorClosing") {
    left.classList.remove("open");
    right.classList.remove("open");
    playSound("door");
  }

  if (action === "permission") {
    startHeartbeat();
  }

  if (action === "sprint") {
    pursuer.classList.remove("exit");
    pursuer.classList.add("visible", "sprint");
    playSound("step");
  }

  if (action === "finalBlack") {
    black.classList.add("active");
  }

  if (action === "enter") {
    enterGame();
  }
}

function enterGame() {
  stopAmbience();
  stopHeartbeat();
  $("cinematic").classList.add("done");
  $("app").classList.add("revealed");
}

$("cinematic").addEventListener("click", (event) => {
  if (event.target.id === "skipCinema") return;
  advanceCinema();
});

$("skipCinema").addEventListener("click", (event) => {
  event.stopPropagation();
  enterGame();
});

window.addEventListener("load", () => {
  setText("点击屏幕继续");
});

function readPlan() {
  return {
    press17: $("press17").checked,
    press18: $("press18").checked,
    exit17: document.querySelector('input[name="exit17"]:checked').value,
    exit18: document.querySelector('input[name="exit18"]:checked').value,
    exit19: document.querySelector('input[name="exit19"]:checked').value,
    aiMode: $("aiMode").value
  };
}

function readParams() {
  return {
    elevatorOneFloor: Number($("elevatorSec").value),
    runnerOneFloor: Number($("runnerSec").value),
    doorTime: Number($("doorSec").value),
    observeTime: Number($("observeSec").value),
    stairToElevator: 1.2,
    exitPenaltyWindow: 2.5,
    tick: 0.1
  };
}

async function startGame() {
  const plan = readPlan();
  const params = readParams();
  const ai = chooseAI(plan);

  clearTimeline();
  showResult("模拟中……", "");
  startAmbience();

  const engine = new GameEngine({ plan, params, ai });
  const result = engine.run();
  lastReplay = result.frames;

  $("replayBtn").disabled = false;

  await playReplay(result.frames, {
    onFrame: (frame) => {
      renderFrame(frame);
      setMeters(frame.exposure, frame.certainty);
    },
    onEvent: (event) => {
      addEvent(event.time, event.text);
      if (event.sound) playSound(event.sound);
    },
    speed: 1
  });

  stopAmbience();

  saveRound({ ...plan, ai, escaped: result.outcome.escaped });
  renderMemory(memorySummary());

  const title = result.outcome.escaped ? "结果：逃逸者胜出" : "结果：追击者胜出";
  const body =
`本局结局：${result.outcome.escaped ? "逃逸者存活，追击者终止。" : "追击者截获，逃逸者终止。"}

AI策略：${ai.label}

你的策略：
- ${plan.press17 ? "按17" : "不按17"}
- ${plan.press18 ? "按18" : "不按18"}
- 17楼开门：${plan.exit17 === "leave" ? "离开电梯" : "留在电梯"}
- 18楼开门：${plan.exit18 === "leave" ? "离开电梯" : "留在电梯"}
- 19楼开门：${plan.exit19 === "leave" ? "走出电梯" : "留在电梯"}

结局判定：
${result.outcome.reason}

本局时间表：
${result.report}

策略评价：
${result.outcome.comment}`;

  showResult(title, body, result.outcome.escaped);
}

async function replayLast() {
  if (!lastReplay) return;
  clearTimeline();
  startAmbience();
  await playReplay(lastReplay, {
    onFrame: (frame) => {
      renderFrame(frame);
      setMeters(frame.exposure, frame.certainty);
    },
    onEvent: (event) => {
      addEvent(event.time, event.text);
      if (event.sound) playSound(event.sound);
    },
    speed: 1
  });
  stopAmbience();
}

$("startBtn").addEventListener("click", startGame);
$("replayBtn").addEventListener("click", replayLast);
$("resetBtn").addEventListener("click", () => {
  resetMemory();
  renderMemory(memorySummary());
  showResult("AI记忆已清空", "下一局 Adaptive 模式不会参考历史。");
});

renderMemory(memorySummary());
renderFrame({
  elevatorFloor: 17,
  pursuerFloor: 17,
  playerFloor: 17,
  playerOutside: false,
  doorOpen: false,
  exposure: 0,
  certainty: 0
});
