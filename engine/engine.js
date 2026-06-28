export class GameEngine {
  constructor({ plan, params, ai }) {
    this.plan = plan;
    this.params = params;
    this.ai = ai;
    this.frames = [];
  }

  run() {
    const elevatorStops = this.buildElevatorStops();
    const pursuerRoute = this.buildPursuerRoute();
    const playerExits = this.buildPlayerExits(elevatorStops);
    const outcome = this.evaluate(elevatorStops, pursuerRoute, playerExits);
    const report = this.makeReport(elevatorStops, pursuerRoute, playerExits);

    this.buildFrames(elevatorStops, pursuerRoute, playerExits, outcome);

    return { frames: this.frames, outcome, report };
  }

  buildElevatorStops() {
    const p = this.params;
    const stops = [];
    let t = 0;

    if (this.plan.press17) {
      stops.push({ floor: 17, open: t, close: t + p.doorTime, text: "电梯在17楼重新开门。", sound: "ding" });
      t += p.doorTime;
    }

    t += p.elevatorOneFloor;

    if (this.plan.press18) {
      stops.push({ floor: 18, open: t, close: t + p.doorTime, text: "电梯在18楼开门。", sound: "ding" });
      t += p.doorTime;
    }

    t += p.elevatorOneFloor;

    stops.push({ floor: 19, open: t, close: t + p.doorTime, text: "电梯到达19楼。", sound: "ding" });
    return stops;
  }

  buildPlayerExits(stops) {
    const exits = [];

    for (const stop of stops) {
      if (stop.floor === 17 && this.plan.press17 && this.plan.exit17 === "leave") {
        exits.push({ floor: 17, time: stop.open + 0.5, text: "玩家在17楼离开电梯。" });
      }

      if (stop.floor === 18 && this.plan.press18 && this.plan.exit18 === "leave") {
        exits.push({ floor: 18, time: stop.open + 0.5, text: "玩家在18楼离开电梯。" });
      }

      if (stop.floor === 19 && this.plan.exit19 === "leave") {
        exits.push({ floor: 19, time: stop.open + 0.5, text: "玩家在19楼走出电梯。" });
      }
    }

    return exits;
  }

  buildPursuerRoute() {
    const p = this.params;
    const route = [];

    if (this.ai.id === "guard17") {
      route.push({ floor: 17, time: 0, text: "追击者守在17楼。", sound: "step" });
      return route;
    }

    if (this.ai.id === "rush19") {
      route.push({ floor: 19, time: p.runnerOneFloor * 2 + p.stairToElevator, text: "追击者直接冲向19楼。", sound: "step" });
      return route;
    }

    if (this.ai.id === "watch18") {
      const arrive18 = p.runnerOneFloor;
      const leave18 = arrive18 + p.observeTime;
      const arrive19 = leave18 + p.runnerOneFloor + p.stairToElevator;

      route.push({ floor: 18, time: arrive18, text: "追击者抵达18楼信息点。", sound: "step" });
      route.push({ floor: 18, time: leave18, text: "追击者结束观察，向19楼收敛。", sound: "heartbeat" });
      route.push({ floor: 19, time: arrive19, text: "追击者抵达19楼电梯口。", sound: "step" });
      return route;
    }

    return route;
  }

  evaluate(stops, route, exits) {
    for (const exit of exits) {
      if (exit.floor === 17 || exit.floor === 18) {
        const sameFloor = route.find(r => r.floor === exit.floor);
        if (sameFloor && sameFloor.time <= exit.time + this.params.exitPenaltyWindow) {
          return {
            escaped: false,
            floor: exit.floor,
            time: Math.max(exit.time, sameFloor.time),
            reason: `玩家在${exit.floor}楼离开电梯，失去电梯门保护。追击者在短时间窗口内抵达同层。`,
            comment: "17/18离梯虽然增加了行动自由，但在当前速度规则下几乎等于主动进入追击者优势区域。"
          };
        }

        return {
          escaped: false,
          floor: exit.floor,
          time: exit.time + this.params.exitPenaltyWindow,
          reason: `玩家在${exit.floor}楼离开电梯。由于该楼层距离追击者更近，且楼梯速度优势明显，离梯路线被追击者重新收敛。`,
          comment: "这是离梯风险规则：17/18可以出去，但通常不是有效生路。"
        };
      }
    }

    for (const stop of stops) {
      const sameFloorArrivals = route.filter(r => r.floor === stop.floor);
      if (!sameFloorArrivals.length) continue;

      const earliest = sameFloorArrivals[0];
      if (earliest.time <= stop.close) {
        return {
          escaped: false,
          floor: stop.floor,
          time: Math.max(stop.open, earliest.time),
          reason: `在${stop.floor}楼开门窗口内，追击者到达同层。`,
          comment: stop.floor === 18
            ? "18楼是追击者最强的信息节点。中途停靠在这里会显著增加被预测风险。"
            : "追击者成功预测了你的出现窗口。"
        };
      }
    }

    const lastStop = stops[stops.length - 1];

    return {
      escaped: true,
      floor: null,
      time: lastStop.close,
      reason: "所有开门窗口都在追击者到达前关闭，玩家获得继续移动机会。",
      comment: "本局成功的关键不是跑赢追击者，而是没有给出可被截获的开门窗口。"
    };
  }

  buildFrames(stops, route, exits, outcome) {
    const endTime = Math.max(outcome.time + 1, ...stops.map(s => s.close), ...route.map(r => r.time), ...exits.map(e => e.time), 1);
    const events = [];

    events.push({ time: 0, text: "电梯门关闭，模拟开始。", sound: "door" });
    events.push({ time: 0.4, text: `AI选择：${this.ai.label}。` });

    for (const stop of stops) {
      events.push({ time: stop.open, text: stop.text, sound: stop.sound });
      events.push({ time: stop.close, text: `${stop.floor}楼门关闭。`, sound: "door" });
    }

    for (const r of route) events.push({ time: r.time, text: r.text, sound: r.sound });
    for (const e of exits) events.push({ time: e.time, text: e.text, sound: "step" });

    if (outcome.escaped) {
      events.push({ time: outcome.time, text: "电梯窗口关闭，逃逸者胜出。", sound: "safe" });
    } else {
      events.push({ time: outcome.time, text: `追击者在${outcome.floor}楼完成截获。`, sound: "fail" });
    }

    events.sort((a, b) => a.time - b.time);
    let eventIndex = 0;

    for (let t = 0; t <= endTime; t += this.params.tick) {
      const frameEvents = [];
      while (eventIndex < events.length && events[eventIndex].time <= t + this.params.tick / 2) {
        frameEvents.push(events[eventIndex]);
        eventIndex++;
      }

      const playerExit = exits.find(e => t >= e.time);
      const playerOutside = Boolean(playerExit);
      const playerFloor = playerExit ? playerExit.floor : this.getElevatorFloorAt(t, stops);

      this.frames.push({
        time: t,
        elevatorFloor: this.getElevatorFloorAt(t, stops),
        pursuerFloor: this.getPursuerFloorAt(t, route),
        playerFloor,
        playerOutside,
        doorOpen: stops.some(s => t >= s.open && t <= s.close),
        exposure: this.exposureAt(t, stops, playerOutside),
        certainty: this.certaintyAt(t, stops, playerOutside),
        events: frameEvents
      });
    }
  }

  getElevatorFloorAt(t, stops) {
    let floor = 17;
    for (const stop of stops) if (t >= stop.open) floor = stop.floor;
    return floor;
  }

  getPursuerFloorAt(t, route) {
    let floor = 17;
    for (const r of route) if (t >= r.time) floor = r.floor;
    return floor;
  }

  exposureAt(t, stops, outside) {
    let score = 12;
    for (const s of stops) if (t >= s.open) score += s.floor === 19 ? 20 : 30;
    if (outside) score += 35;
    return Math.min(100, score);
  }

  certaintyAt(t, stops, outside) {
    let score = 20;
    const passed17 = stops.some(s => s.floor === 17 && t > s.close) || (!this.plan.press17 && t > this.params.elevatorOneFloor / 2);
    const passed18 = stops.some(s => s.floor === 18 && t > s.close) || (!this.plan.press18 && t > this.params.elevatorOneFloor + 0.5);
    if (passed17) score += 20;
    if (passed18) score += 35;
    if (outside) score += 30;
    if (t >= stops[stops.length - 1].open) score = 100;
    return Math.min(100, score);
  }

  makeReport(stops, route, exits) {
    const e = stops.map(s => `${s.floor}F ${s.open.toFixed(1)}-${s.close.toFixed(1)}s`).join(" → ");
    const p = route.map(r => `${r.floor}F @ ${r.time.toFixed(1)}s`).join(" → ");
    const x = exits.length ? exits.map(r => `${r.floor}F离梯 @ ${r.time.toFixed(1)}s`).join(" → ") : "未离梯";
    return `电梯：${e}\n追击者：${p || "无移动"}\n玩家离梯：${x}`;
  }
}
