export async function playReplay(frames, hooks) {
  const speed = hooks.speed || 1;
  const frameDelay = 38 / speed;

  for (const frame of frames) {
    hooks.onFrame(frame);
    for (const event of frame.events) hooks.onEvent(event);
    await new Promise(resolve => setTimeout(resolve, frameDelay));
  }
}
