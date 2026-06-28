function getMemory() {
  return JSON.parse(localStorage.getItem("nineteenF_final_tension_memory") || "[]");
}

export function saveRound(record) {
  const memory = getMemory();
  memory.push(record);
  localStorage.setItem("nineteenF_final_tension_memory", JSON.stringify(memory.slice(-12)));
}

export function resetMemory() {
  localStorage.removeItem("nineteenF_final_tension_memory");
}

export function memorySummary() {
  const memory = getMemory();
  if (!memory.length) return "暂无历史。";

  const direct = memory.filter(m => !m.press17 && !m.press18).length;
  const p17 = memory.filter(m => m.press17).length;
  const p18 = memory.filter(m => m.press18).length;
  const exits = memory.filter(m => m.exit17 === "leave" || m.exit18 === "leave").length;
  const win = memory.filter(m => m.escaped).length;

  return `最近${memory.length}局：直达19 ${direct}｜按17 ${p17}｜按18 ${p18}｜17/18离梯 ${exits}｜逃逸者胜出 ${win}`;
}

function weightedChoice(weights) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (const key in weights) {
    r -= weights[key];
    if (r <= 0) return key;
  }
  return Object.keys(weights)[0];
}

export function chooseAI(plan) {
  const memory = getMemory();

  let weights = {
    guard17: 14,
    watch18: 58,
    rush19: 28
  };

  if (plan.aiMode === "aggressive") {
    weights.rush19 += 28;
    weights.watch18 -= 10;
  }

  if (plan.aiMode === "adaptive" && memory.length >= 3) {
    const recent = memory.slice(-6);
    const directRate = recent.filter(m => !m.press17 && !m.press18).length / recent.length;
    const p17Rate = recent.filter(m => m.press17 || m.exit17 === "leave").length / recent.length;
    const p18Rate = recent.filter(m => m.press18 || m.exit18 === "leave").length / recent.length;

    weights.rush19 += directRate * 45;
    weights.guard17 += p17Rate * 40;
    weights.watch18 += p18Rate * 40;
  }

  if (plan.aiMode === "chaos") {
    weights.guard17 += Math.random() * 35;
    weights.watch18 += Math.random() * 25;
    weights.rush19 += Math.random() * 35;
  }

  const id = weightedChoice(weights);
  const labels = { guard17: "守17", watch18: "18楼观察", rush19: "直冲19" };
  return { id, label: labels[id], weights };
}
