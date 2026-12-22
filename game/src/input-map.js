// One input map for keyboard, mouse steering and touch buttons.

export function createInputMap(canvas) {
  const keys = new Set();
  const touch = { left: false, right: false, drift: false, item: false };
  const input = {
    steer: 0,
    throttle: false,
    brake: false,
    drift: false,
    itemPressed: false,
    startPressed: false,
    restartPressed: false,
    mouseSteer: null,
    consumeItem() {
      const was = input.itemPressed;
      input.itemPressed = false;
      return was;
    },
    consumeStart() {
      const was = input.startPressed;
      input.startPressed = false;
      return was;
    },
    consumeRestart() {
      const was = input.restartPressed;
      input.restartPressed = false;
      return was;
    },
    poll() {
      let steer = 0;
      if (keys.has("arrowleft") || keys.has("a") || touch.left) steer -= 1;
      if (keys.has("arrowright") || keys.has("d") || touch.right) steer += 1;
      if (steer === 0 && input.mouseSteer !== null) steer = input.mouseSteer;
      input.steer = Math.max(-1, Math.min(1, steer));
      input.throttle = keys.has("arrowup") || keys.has("w") || touch.left ||
        touch.right || input.mouseSteer !== null;
      input.brake = keys.has("arrowdown") || keys.has("s");
      input.drift = keys.has("shift") || keys.has(" ") || touch.drift;
      return input;
    }
  };

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat && (key === "e" || key === "enter")) input.itemPressed = true;
    if (!event.repeat && (key === "enter" || key === " ")) input.startPressed = true;
    if (!event.repeat && key === "r") input.restartPressed = true;
    keys.add(key);
  });
  window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());

  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    const rect = canvas.getBoundingClientRect();
    const offset = (event.clientX - rect.left) / rect.width - 0.5;
    input.mouseSteer = Math.abs(offset) < 0.06 ? 0 : Math.max(-1, Math.min(1, offset * 2.4));
  });
  canvas.addEventListener("pointerleave", () => {
    input.mouseSteer = null;
  });
  canvas.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse") {
      input.itemPressed = true;
      input.startPressed = true;
    }
  });

  const bindTouch = (id, field) => {
    const button = document.getElementById(id);
    if (!button) return;
    const on = (event) => {
      event.preventDefault();
      touch[field] = true;
      input.startPressed = true;
      if (field === "item") input.itemPressed = true;
    };
    const off = (event) => {
      event.preventDefault();
      touch[field] = false;
    };
    button.addEventListener("pointerdown", on);
    button.addEventListener("pointerup", off);
    button.addEventListener("pointercancel", off);
    button.addEventListener("pointerleave", off);
  };
  bindTouch("touch-left", "left");
  bindTouch("touch-right", "right");
  bindTouch("touch-drift", "drift");
  bindTouch("touch-item", "item");
  return input;
}
