// Everything the player sees: the dusk sky, the slowly turning ring of petals, the
// dimming that follows progress, and the closing breathing cue. The scene is drawn
// first and then dimmed; the words are drawn after the dim, so they stay readable
// as the room darkens. No text is ever drawn dimmer than the room around it.

import { DUSK_ORDER, PETAL_COUNT } from './puzzle.js';

const WIDTH = 1280;
const HEIGHT = 800;
const CENTER_X = 640;
const CENTER_Y = 430;
const RING_RADIUS = 235;
const SLOT_ANGLE = (Math.PI * 2) / PETAL_COUNT;
const TITLE_FONT = '44px Georgia, "Times New Roman", serif';
const LABEL_FONT = '30px Georgia, "Times New Roman", serif';
const STATUS_FONT = '23px Georgia, "Times New Roman", serif';
const HINT_FONT = '17px Georgia, "Times New Roman", serif';
const SMALL_FONT = '15px Georgia, "Times New Roman", serif';

// The sky never goes black: even fully dimmed, the petals and words stay readable.
const DIM_MAX_ALPHA = 0.55;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const stars = makeStars();

  function makeStars() {
    // Fixed star field, so the sky does not reshuffle between frames.
    let seed = 20261129;
    const next = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const out = [];
    for (let i = 0; i < 90; i += 1) {
      out.push({
        x: 20 + next() * (WIDTH - 40),
        y: 20 + next() * 420,
        radius: 0.6 + next() * 1.5,
        phase: next() * Math.PI * 2,
        speed: 0.2 + next() * 0.5,
      });
    }
    return out;
  }

  // Where a slot sits on the ring right now, given the ring's slow turn.
  function slotPoint(slot, ringAngle, radius = RING_RADIUS) {
    const angle = -Math.PI / 2 + slot * SLOT_ANGLE + ringAngle;
    return {
      x: CENTER_X + Math.cos(angle) * radius,
      y: CENTER_Y + Math.sin(angle) * radius,
      angle,
    };
  }

  function drawSky(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, '#232344');
    sky.addColorStop(0.55, '#2e2a4d');
    sky.addColorStop(1, '#3d2f4e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    for (const star of stars) {
      const twinkle = 0.35 + 0.3 * Math.sin(time * star.speed + star.phase);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = '#e8e2d4';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The moon, low and soft, never bright enough to wake anyone.
    const moonGlow = ctx.createRadialGradient(1120, 108, 8, 1120, 108, 90);
    moonGlow.addColorStop(0, 'rgba(240, 228, 200, 0.28)');
    moonGlow.addColorStop(1, 'rgba(240, 228, 200, 0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(1010, 0, 220, 220);
    ctx.fillStyle = '#efe4c8';
    ctx.beginPath();
    ctx.arc(1120, 108, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(210, 198, 170, 0.5)';
    ctx.beginPath();
    ctx.arc(1106, 98, 9, 0, Math.PI * 2);
    ctx.arc(1132, 120, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRing(view) {
    // The faint band the petals ride on.
    ctx.strokeStyle = 'rgba(232, 226, 212, 0.14)';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, RING_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    // Ghost arcs: each slot shows the hue that belongs there, faintly, so the
    // goal is always visible without a word of instruction.
    view.petals.forEach((petal) => {
      const target = DUSK_ORDER[petal.slot];
      const a0 = -Math.PI / 2 + petal.slot * SLOT_ANGLE + view.ringAngle - SLOT_ANGLE * 0.32;
      const a1 = -Math.PI / 2 + petal.slot * SLOT_ANGLE + view.ringAngle + SLOT_ANGLE * 0.32;
      ctx.strokeStyle = target.fill;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(CENTER_X, CENTER_Y, RING_RADIUS, a0, a1);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // The petals, in slot order, each eased toward where it belongs.
    for (const petal of view.petals) {
      drawPetal(view, petal);
    }

    // The quiet centre: a small moon-disc that fills as the ring settles.
    const fill = ctx.createRadialGradient(CENTER_X, CENTER_Y, 4, CENTER_X, CENTER_Y, 74);
    fill.addColorStop(0, `rgba(240, 228, 200, ${0.10 + 0.35 * view.progress})`);
    fill.addColorStop(1, 'rgba(240, 228, 200, 0)');
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(240, 228, 200, 0.85)';
    ctx.font = '20px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('settle', CENTER_X, CENTER_Y - 12);
    ctx.fillText('slowly', CENTER_X, CENTER_Y + 14);
  }

  function drawPetal(view, petal) {
    const displaySlot = petal.displaySlot ?? petal.slot;
    const angle = -Math.PI / 2 + displaySlot * SLOT_ANGLE + view.ringAngle;
    const lift = petal.lift ?? 0;
    const radius = RING_RADIUS + lift * 30;
    const x = CENTER_X + Math.cos(angle) * radius;
    const y = CENTER_Y + Math.sin(angle) * radius;
    const hue = DUSK_ORDER[petal.hue];
    const selected = view.selectedSlot === petal.slot || view.liftedSlot === petal.slot;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);
    const scale = 1 + lift * 0.12;
    ctx.scale(scale, scale);
    if (petal.settled) {
      ctx.shadowColor = hue.glow;
      ctx.shadowBlur = 22;
    } else if (selected) {
      ctx.shadowColor = '#f2e9d8';
      ctx.shadowBlur = 16;
    }
    // A soft leaf: pointed at the tip, round at the base.
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.bezierCurveTo(32, -22, 28, 24, 0, 38);
    ctx.bezierCurveTo(-28, 24, -32, -22, 0, -52);
    ctx.closePath();
    ctx.fillStyle = hue.fill;
    ctx.globalAlpha = 0.94;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(242, 233, 216, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // A settled petal carries a small pale crescent, its quiet mark of rest.
    if (petal.settled) {
      ctx.fillStyle = 'rgba(242, 233, 216, 0.9)';
      ctx.beginPath();
      ctx.arc(0, -6, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hue.fill;
      ctx.beginPath();
      ctx.arc(2.5, -7.5, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // The selection ring, drawn unrotated around the petal's place.
    if (selected) {
      ctx.strokeStyle = 'rgba(242, 233, 216, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 58, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawWords(view) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#f2e9d8';
    ctx.font = TITLE_FONT;
    ctx.fillText('Lullock', 56, 78);
    ctx.font = '19px Georgia, "Times New Roman", serif';
    ctx.fillStyle = 'rgba(242, 233, 216, 0.8)';
    ctx.fillText('a bedtime puzzle — settle the ring into dusk order', 58, 108);

    // The dusk-order legend, so the goal reads at a glance.
    const legendY = 66;
    let legendX = 470;
    ctx.font = SMALL_FONT;
    ctx.fillStyle = 'rgba(242, 233, 216, 0.75)';
    ctx.fillText('dusk order', legendX, legendY + 5);
    legendX += 82;
    DUSK_ORDER.forEach((hue, i) => {
      ctx.fillStyle = hue.fill;
      ctx.beginPath();
      ctx.arc(legendX + i * 26, legendY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(242, 233, 216, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Status and hint, centred under the ring. During the breathing cue the cue
    // carries its own words, so these stay out of its way.
    if (view.phase !== 'breathing') {
      ctx.textAlign = 'center';
      ctx.font = STATUS_FONT;
      ctx.fillStyle = '#f2e9d8';
      ctx.fillText(view.statusLine, CENTER_X, 726);
      ctx.font = HINT_FONT;
      ctx.fillStyle = 'rgba(242, 233, 216, 0.72)';
      ctx.fillText(view.hintLine, CENTER_X, 758);
      ctx.font = SMALL_FONT;
      ctx.fillStyle = 'rgba(242, 233, 216, 0.55)';
      ctx.fillText(view.soundLine, CENTER_X, 784);
    }
  }

  function drawBreath(view, time) {
    // The room goes darker still, and one circle breathes.
    ctx.fillStyle = 'rgba(10, 10, 26, 0.72)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const breath = view.breath;
    const scale = breath.circleScale();
    const radius = 84 + 118 * scale;
    const glow = ctx.createRadialGradient(CENTER_X, 380, 10, CENTER_X, 380, radius + 60);
    glow.addColorStop(0, 'rgba(232, 201, 138, 0.30)');
    glow.addColorStop(1, 'rgba(232, 201, 138, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(CENTER_X - radius - 80, 380 - radius - 80, (radius + 80) * 2, (radius + 80) * 2);
    ctx.fillStyle = 'rgba(232, 201, 138, 0.38)';
    ctx.beginPath();
    ctx.arc(CENTER_X, 380, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 233, 216, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(CENTER_X, 380, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2e9d8';
    ctx.font = LABEL_FONT;
    ctx.fillText(breath.label(), CENTER_X, 620);
    ctx.font = STATUS_FONT;
    ctx.fillStyle = 'rgba(242, 233, 216, 0.8)';
    ctx.fillText(breath.caption(), CENTER_X, 660);
    if (breath.done) {
      ctx.font = HINT_FONT;
      ctx.fillStyle = 'rgba(242, 233, 216, 0.72)';
      ctx.fillText('Click anywhere, or press Enter, to begin again', CENTER_X, 700);
    }
  }

  // Draw one frame. `view` carries the whole session: petals, ring angle, dim,
  // phase, breath state and the three lines of words.
  function draw(view, time) {
    drawSky(time);
    drawRing(view);
    // The dim: a slow veil over the scene, never over the words.
    if (view.dim > 0.001) {
      ctx.fillStyle = `rgba(8, 10, 26, ${(DIM_MAX_ALPHA * view.dim).toFixed(3)})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
    drawWords(view);
    if (view.phase === 'breathing') {
      drawBreath(view, time);
    }
  }

  return { draw, slotPoint, WIDTH, HEIGHT, RING_RADIUS };
}
