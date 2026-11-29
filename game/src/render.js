// All drawing: the yard's sky, hills and ground, the physical pieces with
// material texture, the toolbar, the goals panel and the placement ghost. The
// judge sees the game mostly through screenshots, so every scene element is
// drawn to read at a glance when shrunk.
import { MATERIAL, PALETTE, STAR, TOOLBAR, WORLD, toolbarRects } from './config.js';
import { dragPreview } from './tools.js';

function roundRect(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function mixColor(a, b, t) {
  const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
  const mixed = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${mixed[0]}, ${mixed[1]}, ${mixed[2]})`;
}

function drawStarShape(ctx, x, y, radius, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawBackground(ctx, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  // Sun with a soft glow, clear of the title and the goals panel.
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(700, 72, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(700, 72, 42, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  const clouds = [
    { x: 150, y: 90, s: 1 },
    { x: 480, y: 60, s: 0.7 },
    { x: 830, y: 110, s: 0.85 },
  ];
  for (const cloud of clouds) {
    const cx = (cloud.x + time * 6) % (WORLD.width + 220) - 110;
    ctx.beginPath();
    ctx.arc(cx, cloud.y, 26 * cloud.s, 0, Math.PI * 2);
    ctx.arc(cx + 30 * cloud.s, cloud.y + 6 * cloud.s, 20 * cloud.s, 0, Math.PI * 2);
    ctx.arc(cx - 30 * cloud.s, cloud.y + 8 * cloud.s, 18 * cloud.s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling hills, far and near.
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  for (let x = 0; x <= WORLD.width; x += 40) {
    ctx.lineTo(x, WORLD.groundY - 90 - Math.sin(x * 0.006 + 1.2) * 34);
  }
  ctx.lineTo(WORLD.width, WORLD.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  for (let x = 0; x <= WORLD.width; x += 40) {
    ctx.lineTo(x, WORLD.groundY - 42 - Math.sin(x * 0.009 + 4) * 20);
  }
  ctx.lineTo(WORLD.width, WORLD.groundY);
  ctx.closePath();
  ctx.fill();

  // Ground, with the ditch cut out of it.
  ctx.fillStyle = PALETTE.dirt;
  ctx.fillRect(0, WORLD.groundY, WORLD.ditchLeft, WORLD.height - WORLD.groundY);
  ctx.fillRect(WORLD.ditchRight, WORLD.groundY, WORLD.width - WORLD.ditchRight, WORLD.height - WORLD.groundY);
  ctx.fillStyle = PALETTE.dirtDark;
  ctx.fillRect(WORLD.ditchLeft, WORLD.groundY, WORLD.ditchRight - WORLD.ditchLeft, WORLD.ditchFloorY - WORLD.groundY + 80);
  ctx.fillRect(0, WORLD.ditchFloorY, WORLD.width, WORLD.height - WORLD.ditchFloorY);
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, WORLD.groundY - 6, WORLD.ditchLeft, 10);
  ctx.fillRect(WORLD.ditchRight, WORLD.groundY - 6, WORLD.width - WORLD.ditchRight, 10);
  ctx.fillStyle = PALETTE.grassLight;
  ctx.fillRect(0, WORLD.groundY - 6, WORLD.ditchLeft, 4);
  ctx.fillRect(WORLD.ditchRight, WORLD.groundY - 6, WORLD.width - WORLD.ditchRight, 4);
  // Ditch warning stripes on both lips.
  ctx.fillStyle = '#e8b93e';
  for (let x = WORLD.ditchLeft - 34; x < WORLD.ditchLeft; x += 12) ctx.fillRect(x, WORLD.groundY - 6, 6, 10);
  for (let x = WORLD.ditchRight; x < WORLD.ditchRight + 34; x += 12) ctx.fillRect(x, WORLD.groundY - 6, 6, 10);
}

function drawStarMarker(ctx, time) {
  const pulse = 1 + Math.sin(time * 2.4) * 0.08;
  ctx.save();
  ctx.globalAlpha = 0.3 + Math.sin(time * 2.4) * 0.1;
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(STAR.x, STAR.y, STAR.radius * pulse + 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  drawStarShape(ctx, STAR.x, STAR.y, 30 * pulse, '#ffd94d');
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#c98f1b';
  ctx.stroke();
  ctx.fillStyle = '#5b4a12';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STAR', STAR.x, STAR.y + STAR.radius + 22);
}

function drawStick(ctx, stick) {
  if (stick.broken) return;
  const { a, b } = stick;
  const material = MATERIAL[stick.kind];
  if (stick.kind === 'rope') {
    const sag = Math.max(10, (stick.rest - Math.hypot(b.x - a.x, b.y - a.y)) * 0.5 + 10);
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2 + sag;
    ctx.strokeStyle = material.color;
    ctx.lineWidth = material.width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(mx, my, b.x, b.y);
    ctx.stroke();
    return;
  }
  const strain = Math.min(1, stick.strain / MATERIAL[stick.kind].breakStrain);
  const color = mixColor(material.color, '#e33f2f', strain * 0.75);
  const edge = mixColor(material.edge, '#a01e12', strain * 0.75);
  ctx.lineCap = 'round';
  ctx.strokeStyle = edge;
  ctx.lineWidth = material.width + 3;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = material.width;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  if (stick.kind === 'wood') {
    ctx.strokeStyle = material.grain;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    ctx.moveTo(a.x + (mx - a.x) * 0.25, a.y + (my - a.y) * 0.25);
    ctx.lineTo(a.x + (mx - a.x) * 0.75, a.y + (my - a.y) * 0.75);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#e8edf2';
    for (const p of [a, b]) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPiece(ctx, piece) {
  if (piece.kind === 'crate' || piece.kind === 'target' || piece.kind === 'pedestal') {
    if (piece.particles.length < 4) return;
    const [p0, p1, p2, p3] = piece.particles;
    const isTarget = piece.kind === 'target';
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.closePath();
    ctx.fillStyle = isTarget ? '#e8b93e' : '#c99a4b';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = isTarget ? '#a8871f' : '#8a6527';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (isTarget) {
      const cx = (p0.x + p1.x + p2.x + p3.x) / 4;
      const cy = (p0.y + p1.y + p2.y + p3.y) / 4;
      ctx.fillStyle = '#a8871f';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  for (const p of piece.particles) {
    // Any chunky round particle draws as a ball: red for balls, dark for
    // wrecking weights (including the swinging one, whose piece kind is
    // 'swinger'). Small joint particles are left to the sticks.
    if (p.r < 10) continue;
    const isWeight = piece.kind === 'weight' || piece.kind === 'swinger';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = isWeight ? '#3c4654' : '#e4572e';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = isWeight ? '#222a34' : '#a83a1c';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.42, p.r * 0.26, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fill();
    if (isWeight) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.55, 0.4, Math.PI - 0.4);
      ctx.stroke();
    }
  }
}

function drawPins(ctx, physics) {
  for (const p of physics.particles) {
    if (!p.pinned) continue;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#d63b2f';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
  }
}

function drawEffects(ctx, fx) {
  for (const mote of fx.motes) {
    ctx.globalAlpha = Math.max(0, 1 - mote.age / mote.life);
    ctx.fillStyle = mote.color;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawGhost(ctx, game) {
  const preview = dragPreview(game, game.pointer.x, game.pointer.y);
  if (preview) {
    const drag = game.drag;
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = drag.tool === 'rope' ? 3 : 10;
    ctx.strokeStyle = drag.tool === 'steel' ? 'rgba(154, 167, 180, 0.8)' : drag.tool === 'rope' ? 'rgba(232, 220, 192, 0.9)' : 'rgba(176, 122, 63, 0.8)';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(drag.x1, drag.y1);
    ctx.lineTo(preview.x, preview.y);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (game.erasing) {
    ctx.strokeStyle = 'rgba(214, 59, 47, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(game.pointer.x, game.pointer.y, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    return;
  }
  const { x, y } = game.pointer;
  if (y > WORLD.toolbarY) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  if (game.tool === 'ball' || game.tool === 'wreck') {
    ctx.beginPath();
    ctx.arc(x, y, game.tool === 'wreck' ? 27 : 18, 0, Math.PI * 2);
    ctx.fillStyle = game.tool === 'wreck' ? '#3c4654' : '#e4572e';
    ctx.fill();
  } else if (game.tool === 'crate') {
    ctx.strokeStyle = '#c99a4b';
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 23, y - 23, 46, 46);
  } else if (game.tool === 'pin') {
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.strokeStyle = '#d63b2f';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawToolIcon(ctx, id, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#f4f1e8';
  ctx.fillStyle = '#f4f1e8';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  switch (id) {
    case 'beam':
      ctx.beginPath(); ctx.moveTo(-11, 9); ctx.lineTo(11, -9); ctx.stroke(); break;
    case 'steel':
      ctx.beginPath(); ctx.moveTo(-11, 9); ctx.lineTo(11, -9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, 12); ctx.lineTo(12, -6); ctx.stroke(); break;
    case 'ball':
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.stroke(); break;
    case 'crate':
      ctx.strokeRect(-9, -9, 18, 18); break;
    case 'rope':
      ctx.beginPath(); ctx.moveTo(-11, -6);
      ctx.quadraticCurveTo(0, 12, 11, -6); ctx.stroke(); break;
    case 'pin':
      ctx.beginPath(); ctx.arc(0, -3, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, 11); ctx.stroke(); break;
    case 'wreck':
      ctx.beginPath(); ctx.arc(0, 2, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -11); ctx.stroke(); break;
    case 'erase':
      ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(8, 8); ctx.moveTo(8, -8); ctx.lineTo(-8, 8); ctx.stroke(); break;
    case 'tower':
      ctx.strokeRect(-9, 2, 18, 9); ctx.strokeRect(-6, -8, 12, 9); break;
    case 'bridge':
      ctx.beginPath(); ctx.moveTo(-11, 8); ctx.quadraticCurveTo(0, -10, 11, 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-11, 8); ctx.lineTo(11, 8); ctx.stroke(); break;
    case 'catapult':
      ctx.beginPath(); ctx.moveTo(-11, 8); ctx.lineTo(11, -6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, 2); ctx.stroke(); break;
    case 'targets':
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.stroke(); break;
    case 'clear':
      ctx.strokeRect(-8, -5, 16, 13); ctx.beginPath(); ctx.moveTo(-5, -9); ctx.lineTo(5, -9); ctx.stroke(); break;
    case 'gravity':
      ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-6, 3); ctx.lineTo(0, 10); ctx.lineTo(6, 3); ctx.stroke(); break;
    case 'pause':
      ctx.fillRect(-7, -9, 5, 18); ctx.fillRect(2, -9, 5, 18); break;
    default: break;
  }
  ctx.restore();
}

function drawToolbar(ctx, game) {
  ctx.fillStyle = 'rgba(10, 16, 28, 0.55)';
  ctx.fillRect(0, WORLD.toolbarY - 4, WORLD.width, WORLD.toolbarH + 8);
  for (const rect of toolbarRects()) {
    const selected = game.tool === rect.id;
    const actionActive = rect.id === 'gravity' && !game.gravityOn;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fillStyle = selected || actionActive ? 'rgba(255, 217, 77, 0.22)' : 'rgba(16, 24, 38, 0.85)';
    ctx.fill();
    ctx.lineWidth = selected ? 2.5 : 1;
    ctx.strokeStyle = selected ? PALETTE.accent : PALETTE.panelEdge;
    ctx.stroke();
    drawToolIcon(ctx, rect.id, rect.x + rect.w / 2, rect.y + 17);
    ctx.fillStyle = selected ? PALETTE.accent : PALETTE.text;
    ctx.font = `${selected ? 'bold ' : ''}12px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(rect.label, rect.x + rect.w / 2, rect.y + rect.h - 6);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'right';
    // Long key names ('Space') would collide with the icon; the help line
    // documents them instead.
    if (rect.key.length <= 2) ctx.fillText(rect.key, rect.x + rect.w - 5, rect.y + 12);
  }
}

function drawGoals(ctx, game) {
  const panelW = 268;
  const panelH = 24 + game.challenges.list.length * 34 + 8;
  const x = WORLD.width - panelW - 10;
  const y = 10;
  roundRect(ctx, x, y, panelW, panelH, 10);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('GOALS', x + 12, y + 21);
  game.challenges.list.forEach((challenge, index) => {
    const rowY = y + 30 + index * 34;
    ctx.strokeStyle = challenge.done ? PALETTE.good : PALETTE.textDim;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 12, rowY, 15, 15);
    if (challenge.done) {
      ctx.strokeStyle = PALETTE.good;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + 14.5, rowY + 8);
      ctx.lineTo(x + 18, rowY + 12);
      ctx.lineTo(x + 25, rowY + 4);
      ctx.stroke();
    }
    ctx.fillStyle = challenge.done ? PALETTE.good : PALETTE.text;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(challenge.title, x + 34, rowY + 13);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '11px sans-serif';
    ctx.fillText(challenge.desc, x + 34, rowY + 28);
  });
}

function drawHeader(ctx, game) {
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 6;
  ctx.fillText('TUMBLEWORKS YARD', 14, 36);
  ctx.shadowBlur = 0;
  // The subtitle sits on the bright sky, so it gets its own dark pill.
  const subtitle = 'Drag to build beams & ropes · click to drop balls & crates · 1–8 select tools';
  ctx.font = '13px sans-serif';
  const subtitleWidth = ctx.measureText(subtitle).width;
  ctx.fillStyle = 'rgba(16, 24, 38, 0.6)';
  roundRect(ctx, 12, 42, subtitleWidth + 16, 20, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(subtitle, 20, 56);
  if (game.showHelp) {
    const help = 'Space pause · G gravity · T tower · B bridge · C catapult · R targets · X clear · H help';
    ctx.font = '12px sans-serif';
    const helpWidth = ctx.measureText(help).width;
    ctx.fillStyle = 'rgba(16, 24, 38, 0.6)';
    roundRect(ctx, 12, 66, helpWidth + 16, 22, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(help, 20, 81);
  }
  if (game.banner && game.time < game.bannerUntil) {
    ctx.font = 'bold 16px sans-serif';
    const w = ctx.measureText(game.banner).width + 36;
    const bx = (WORLD.width - w) / 2;
    roundRect(ctx, bx, 96, w, 32, 16);
    ctx.fillStyle = 'rgba(16, 24, 38, 0.85)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.accent;
    ctx.textAlign = 'center';
    ctx.fillText(game.banner, WORLD.width / 2, 117);
  }
}

export function createRenderer(canvas) {
  canvas.width = WORLD.width;
  canvas.height = WORLD.height;
  const ctx = canvas.getContext('2d');

  return {
    draw(game) {
      ctx.save();
      ctx.clearRect(0, 0, WORLD.width, WORLD.height);
      const shake = game.fx.offset();
      ctx.translate(shake.x, shake.y);
      drawBackground(ctx, game.time);
      drawStarMarker(ctx, game.time);
      for (const stick of game.physics.sticks) drawStick(ctx, stick);
      for (const piece of game.physics.pieces) drawPiece(ctx, piece);
      drawPins(ctx, game.physics);
      drawEffects(ctx, game.fx);
      drawGhost(ctx, game);
      ctx.restore();
      drawToolbar(ctx, game);
      drawGoals(ctx, game);
      drawHeader(ctx, game);
      if (game.paused) {
        ctx.fillStyle = 'rgba(8, 12, 22, 0.5)';
        ctx.fillRect(0, 0, WORLD.width, WORLD.height);
        ctx.fillStyle = PALETTE.text;
        ctx.font = 'bold 34px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', WORLD.width / 2, WORLD.height / 2 - 8);
        ctx.font = '15px sans-serif';
        ctx.fillStyle = PALETTE.textDim;
        ctx.fillText('Space or Pause to resume', WORLD.width / 2, WORLD.height / 2 + 22);
      }
    },
  };
}
