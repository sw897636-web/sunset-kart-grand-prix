// Karts drawn as little machines: body, spoiler, helmet, number roundel, effects.

function drawSmoke(ctx, kart, now) {
  for (const puff of kart.smoke) {
    const age = now - puff.bornAt;
    const alpha = Math.max(0, 0.58 - age * 0.75);
    ctx.fillStyle = puff.dirt
      ? "rgba(160,120,70," + alpha + ")"
      : "rgba(240,240,240," + alpha + ")";
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, 9 + age * 30, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBoostFlames(ctx, kart, now) {
  if (now >= kart.boostUntil) return;
  const flicker = 46 + Math.sin(now * 46 + kart.slot) * 14;
  for (const side of [-13, 13]) {
    const gradient = ctx.createLinearGradient(-30, side, -30 - flicker, side);
    gradient.addColorStop(0, "rgba(255,240,170,0.98)");
    gradient.addColorStop(0.45, "rgba(255,133,0,0.95)");
    gradient.addColorStop(1, "rgba(230,57,70,0.15)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(-28, side - 10);
    ctx.lineTo(-30 - flicker, side);
    ctx.lineTo(-28, side + 10);
    ctx.closePath();
    ctx.fill();
  }
}

function drawKartBody(ctx, kart, now) {
  const { color, accent, number } = kart.def;
  ctx.save();
  ctx.translate(kart.x, kart.y);
  ctx.rotate(kart.heading);
  drawBoostFlames(ctx, kart, now);
  ctx.fillStyle = "rgba(0,0,0,0.34)";
  ctx.beginPath();
  ctx.ellipse(5, 8, 36, 25, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wheels with pale hubs.
  ctx.fillStyle = "#15181f";
  for (const [wx, wy] of [[22, -24], [22, 24], [-22, -25], [-22, 25]]) {
    ctx.beginPath();
    ctx.roundRect(wx - 11, wy - 7, 22, 14, 5);
    ctx.fill();
    ctx.fillStyle = "#e9ecef";
    ctx.beginPath();
    ctx.arc(wx, wy, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#15181f";
  }
  // Tapered body shell.
  const shell = ctx.createLinearGradient(-34, 0, 38, 0);
  shell.addColorStop(0, color);
  shell.addColorStop(1, accent === "#ffffff" ? color : accent);
  ctx.fillStyle = shell;
  ctx.strokeStyle = "rgba(10,15,30,0.65)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, 0);
  ctx.quadraticCurveTo(34, -19, 12, -21);
  ctx.lineTo(-24, -22);
  ctx.quadraticCurveTo(-36, -20, -36, 0);
  ctx.quadraticCurveTo(-36, 20, -24, 22);
  ctx.lineTo(12, 21);
  ctx.quadraticCurveTo(34, 19, 40, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Nose stripe and side pods.
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(39, 0);
  ctx.lineTo(14, -7);
  ctx.lineTo(14, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-16, -23, 26, 7);
  ctx.fillRect(-16, 16, 26, 7);
  // Rear spoiler on two struts.
  ctx.fillStyle = "#14213d";
  ctx.fillRect(-38, -15, 6, 5);
  ctx.fillRect(-38, 10, 6, 5);
  ctx.fillStyle = color;
  ctx.strokeStyle = "rgba(10,15,30,0.7)";
  ctx.beginPath();
  ctx.roundRect(-44, -27, 11, 54, 4);
  ctx.fill();
  ctx.stroke();
  // Seat, driver suit and helmet with visor.
  ctx.fillStyle = "#22304d";
  ctx.beginPath();
  ctx.roundRect(-20, -14, 24, 28, 8);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(-7, 0, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(-5, 0, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#caf0f8";
  ctx.beginPath();
  ctx.ellipse(1, 0, 6.5, 8.5, 0, -1.25, 1.25);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-5, 0, 10.5, Math.PI * 0.72, Math.PI * 1.28);
  ctx.stroke();
  // Number roundel on the nose.
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#14213d";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(24, 0, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#14213d";
  ctx.font = "900 15px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(number), 24, 1);
  ctx.restore();

  if (now < kart.shieldUntil) {
    ctx.save();
    ctx.translate(kart.x, kart.y);
    ctx.strokeStyle = "rgba(200,120,255,0.9)";
    ctx.fillStyle = "rgba(181,23,245,0.16)";
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 9]);
    ctx.lineDashOffset = -now * 60;
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (now < kart.spinUntil) {
    ctx.save();
    ctx.translate(kart.x, kart.y - 52);
    ctx.fillStyle = "#ffd60a";
    ctx.font = "900 26px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    for (let i = 0; i < 3; i += 1) {
      const angle = now * 7 + i * (Math.PI * 2 / 3);
      ctx.fillText("*", Math.cos(angle) * 26, Math.sin(angle) * 9);
    }
    ctx.restore();
  }
}

export function drawKarts(ctx, karts, now) {
  for (const kart of karts) drawSmoke(ctx, kart, now);
  const byDepth = [...karts].sort((a, b) => a.y - b.y);
  for (const kart of byDepth) drawKartBody(ctx, kart, now);
  for (const kart of karts) {
    if (kart.isPlayer) {
      const bounce = Math.abs(Math.sin(now * 4.5)) * 9;
      ctx.save();
      ctx.translate(kart.x, kart.y - 66 - bounce);
      ctx.fillStyle = "#ffd60a";
      ctx.strokeStyle = "#14213d";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.lineTo(-13, -4);
      ctx.lineTo(13, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.save();
      ctx.font = "800 15px 'Trebuchet MS', sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(10,15,30,0.75)";
      ctx.fillStyle = "#ffffff";
      ctx.strokeText(kart.def.name, kart.x, kart.y - 46);
      ctx.fillText(kart.def.name, kart.x, kart.y - 46);
      ctx.restore();
    }
  }
}
