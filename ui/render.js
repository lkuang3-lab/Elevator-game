const $ = (id) => document.getElementById(id);

const elevator = $("elevator");
const pursuer = $("pursuer");
const player = $("player");
const door = $("door");
const timeline = $("timeline");
const result = $("result");
const analysis = $("analysis");
const exposureBar = $("exposureBar");
const certaintyBar = $("certaintyBar");
const memoryText = $("memoryText");

const FLOOR_TOP_ELEVATOR = { 17: "396px", 18: "216px", 19: "36px" };
const FLOOR_TOP_PURSUER = { 17: "408px", 18: "228px", 19: "48px" };
const FLOOR_TOP_PLAYER = { 17: "410px", 18: "230px", 19: "50px" };

export function renderFrame(frame) {
  elevator.style.top = FLOOR_TOP_ELEVATOR[Math.round(frame.elevatorFloor)];
  pursuer.style.top = FLOOR_TOP_PURSUER[Math.round(frame.pursuerFloor)];
  player.style.top = FLOOR_TOP_PLAYER[Math.round(frame.playerFloor)];
  player.classList.toggle("out", frame.playerOutside);
  door.textContent = Math.round(frame.elevatorFloor);
  elevator.classList.toggle("open", frame.doorOpen);
  pursuer.classList.toggle("active", true);
}

export function addEvent(time, text) {
  const div = document.createElement("div");
  div.className = "event";
  div.innerHTML = `<b>${time.toFixed(1)}s</b>　${text}`;
  timeline.appendChild(div);
  timeline.scrollTop = timeline.scrollHeight;
}

export function clearTimeline() {
  timeline.innerHTML = "";
}

export function setMeters(exposure, certainty) {
  exposureBar.style.width = `${exposure}%`;
  certaintyBar.style.width = `${certainty}%`;
}

export function showResult(title, body, escaped = null) {
  result.textContent = title;
  result.style.color = escaped === null ? "var(--text)" : escaped ? "var(--safe)" : "var(--danger)";
  analysis.textContent = body;
}

export function renderMemory(text) {
  memoryText.textContent = text;
}
