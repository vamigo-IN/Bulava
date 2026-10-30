'use client';

import { useEffect } from 'react';
import { INTRO_DONE_EVENT } from '../intro-events';
import { perspectiveOf } from './units';

/**
 * The stage hero's camera rig on the web (final.md §3.1.4): it reads only the
 * stage's DOM (`data-pose`), never set art.
 *
 *  - `.bulava-stage-rig`, the outer element: the breath is CSS (StageStyles);
 *    here the scroll dolly, translate3d(0, 0, D·u) with D growing to the set's
 *    `dolly` as the hero scrolls away (the camera walks in as the guest leaves):
 *    a paused Web Animation whose time the scroll sets, so no style is written
 *    per scroll frame (its length in px, as a keyframe never reads var()).
 *  - `.bulava-stage-look`, the inner element: the pointer (a mouse) or the
 *    phone's tilt (Android; iOS asks permission, so it stays still) turns the
 *    view up to ±4° of yaw and ±2.5° of pitch, written about eleven times a
 *    second while it moves and eased between by the stylesheet's transition (a
 *    tilt under half a degree is noise and moves nothing). The pivot is the
 *    horizon point a lens-length ahead of the eye: near things slide one way,
 *    far ones the other, the subject almost still.
 *  - Off screen it pauses everything (`.bulava-stage-off`). The camera's
 *    elements are layers for the page's whole life (StageStyles): nothing here
 *    toggles `will-change`, so no piece is re-rastered when the rig starts.
 *  - It waits while a stage opening holds the camera (`data-opening-state`, or
 *    the opening's overlay still on the page) and starts on `bulava:intro-done`.
 *  - Reduced motion: nothing moves; the rest pose is the design.
 *
 * Before any of that it checks the stage's units: where a browser cannot use
 * container units inside perspective or transforms (older iOS), it writes
 * `--u` in px on the stage box and keeps it in step with the box's size.
 */
export function StageRig({ rootId }: { rootId: string }) {
  useEffect(() => {
    const root = document.getElementById(rootId);
    if (!root) return;
    const stages = Array.from(root.querySelectorAll<HTMLElement>('[data-bulava-stage]')).filter((s) => s.dataset.mode === 'live' || s.dataset.mode === 'preview');
    if (!stages.length) return;
    const units = stages.map(keepUnits);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rigs = reduce ? [] : stages.map((stage) => rigOf(stage, root));
    return () => {
      for (const stop of units) stop();
      for (const rig of rigs) rig();
    };
  }, [rootId]);
  return null;
}

/**
 * The stage box's --u where container units fail: the lens's perspective should be p·u px; when it is not
 * (cq units unsupported, or not inside perspective), --u is written in px from the box and kept in step.
 * The box is measured in its own CSS px (computed sizes, as the lens's perspective is): a client rect would
 * carry an ancestor's zoom or scale (a canvas stand-in's zoom), and px written from it are zoomed again.
 */
function keepUnits(stage: HTMLElement): () => void {
  const lens = stage.querySelector<HTMLElement>('.bulava-stage-lens');
  if (!lens) return () => undefined;
  const expected = () => unitOf(stage);
  const fov = (() => {
    try {
      return Number((JSON.parse(stage.dataset.pose ?? '{}') as { fov?: number }).fov) || 60;
    } catch {
      return 60;
    }
  })();
  const unit = expected();
  if (!unit) return () => undefined;
  const measured = Number.parseFloat(getComputedStyle(lens).perspective);
  const p = perspectiveOf(fov) * unit;
  const supported = (() => {
    try {
      return CSS.supports('height', '1cqh');
    } catch {
      return false;
    }
  })();
  if (supported && Number.isFinite(measured) && Math.abs(measured - p) <= Math.max(1, p * 0.01)) return () => undefined;
  const write = () => {
    const next = expected();
    if (next) stage.style.setProperty('--u', `${Math.round(next * 100000) / 100000}px`);
  };
  write();
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(write);
  observer?.observe(stage);
  window.addEventListener('resize', write, { passive: true });
  return () => {
    observer?.disconnect();
    window.removeEventListener('resize', write);
  };
}

const MAX_YAW = 4;
const MAX_PITCH = 2.5;
/** The look's step toward its aim at each write, and the writes' interval (the stylesheet's transition fills between). */
const LOOK_STEP = 0.45;
const LOOK_MS = 90;
/** A tilt that moves the aim less than half a degree (of the 25° that turn the view fully) is the sensor's noise. */
const TILT_NOISE = 0.5 / 25;
const clamp1 = (v: number) => (v < -1 ? -1 : v > 1 ? 1 : v);

/** The stage box's unit in px (its --u is max(h/800, w/1200)), measured in its own CSS px as keepUnits does. */
function unitOf(stage: HTMLElement): number {
  const box = getComputedStyle(stage);
  const w = Number.parseFloat(box.width);
  const h = Number.parseFloat(box.height);
  return w > 0 && h > 0 ? Math.max(h / 800, w / 1200) : 0;
}

/** One stage's rig; returns its teardown. */
function rigOf(stage: HTMLElement, root: HTMLElement): () => void {
  const rig = stage.querySelector<HTMLElement>('.bulava-stage-rig');
  const look = stage.querySelector<HTMLElement>('.bulava-stage-look');
  if (!rig || !look) return () => undefined;
  const hero = stage.closest<HTMLElement>('[data-bulava-stage-hero]') ?? stage;
  const dolly = (() => {
    try {
      return Math.max(0, Number((JSON.parse(stage.dataset.pose ?? '{}') as { dolly?: number }).dolly) || 0);
    } catch {
      return 0;
    }
  })();

  let onScreen = true;
  let active = false;
  let frame = 0;
  let timer = 0;
  let target = { x: 0, y: 0 };
  let current = { x: 0, y: 0 };
  let lookAt = '';
  let dollyAnim: Animation | null = null;
  let dollyUnit = 0;

  /** A stage opening still owns the camera: its state on the stage, or its overlay still on the page. */
  const held = () => !!stage.dataset.openingState || !!root.querySelector('[data-stage-opening]:not([data-done])');

  /** The scroll dolly's animation for the box's current size (rebuilt when the unit changes), or null. */
  const dollyOf = () => {
    const unit = unitOf(stage);
    if (!dolly || !unit || typeof rig.animate !== 'function') return null;
    if (dollyAnim && Math.abs(unit - dollyUnit) < 0.0005) return dollyAnim;
    const at = dollyAnim?.currentTime ?? 0;
    dollyAnim?.cancel();
    dollyUnit = unit;
    dollyAnim = rig.animate([{ transform: 'translate3d(0px, 0px, 0px)' }, { transform: `translate3d(0px, 0px, ${Math.round(dolly * unit * 100) / 100}px)` }], { duration: 1000, fill: 'both', easing: 'linear' });
    dollyAnim.pause();
    dollyAnim.currentTime = typeof at === 'number' ? at : 0;
    return dollyAnim;
  };

  /** The scroll dolly: how far the hero has scrolled past the top, as a share of its height. */
  const scroll = () => {
    frame = 0;
    if (!active) return;
    const anim = dollyOf();
    if (!anim) return;
    const rect = hero.getBoundingClientRect();
    const share = rect.height ? Math.min(1, Math.max(0, -rect.top / rect.height)) : 0;
    anim.currentTime = Math.round(share * 1000);
  };
  const schedule = () => {
    if (active && !frame) frame = requestAnimationFrame(scroll);
  };

  const lookTick = () => {
    current = { x: current.x + (target.x - current.x) * LOOK_STEP, y: current.y + (target.y - current.y) * LOOK_STEP };
    if (Math.abs(target.x - current.x) < 0.004 && Math.abs(target.y - current.y) < 0.004) current = { ...target };
    const yaw = Math.round(current.x * MAX_YAW * 100) / 100;
    const pitch = Math.round(-current.y * MAX_PITCH * 100) / 100;
    const next = yaw || pitch ? `rotateY(${yaw}deg) rotateX(${pitch}deg)` : '';
    if (next !== lookAt) {
      lookAt = next;
      look.style.transform = next;
    }
    if (current.x === target.x && current.y === target.y) {
      window.clearInterval(timer);
      timer = 0;
    }
  };
  const aim = (x: number, y: number) => {
    target = { x, y };
    if (active && !timer) timer = window.setInterval(lookTick, LOOK_MS);
  };

  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    aim(clamp1((e.clientX / window.innerWidth - 0.5) * 2), clamp1((e.clientY / window.innerHeight - 0.5) * 2));
  };
  const onTilt = (e: DeviceOrientationEvent) => {
    if (e.gamma === null || e.beta === null) return;
    const x = clamp1(e.gamma / 25);
    const y = clamp1((e.beta - 40) / 25);
    if (Math.abs(x - target.x) < TILT_NOISE && Math.abs(y - target.y) < TILT_NOISE) return;
    aim(x, y);
  };
  const onResize = () => {
    dollyOf();
    schedule();
  };

  const start = () => {
    if (active) return;
    active = true;
    window.addEventListener('scroll', schedule, { passive: true, capture: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('deviceorientation', onTilt, { passive: true });
    schedule();
  };
  const stop = () => {
    if (!active) return;
    active = false;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    window.clearInterval(timer);
    timer = 0;
    window.removeEventListener('scroll', schedule, { capture: true });
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('deviceorientation', onTilt);
  };
  /** Run while on screen and no opening holds the camera. */
  const decide = () => {
    if (onScreen && !held()) start();
    else stop();
  };

  const io =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(
          (entries) => {
            const entry = entries[entries.length - 1];
            if (!entry) return;
            onScreen = entry.isIntersecting;
            stage.classList.toggle('bulava-stage-off', !onScreen);
            decide();
          },
          { threshold: 0 },
        );
  io?.observe(hero);
  // An opening starting or ending (its state on the stage, its overlay leaving the page).
  const mo = typeof MutationObserver === 'undefined' ? null : new MutationObserver(decide);
  mo?.observe(stage, { attributes: true, attributeFilter: ['data-opening-state'] });
  mo?.observe(root, { childList: true });
  window.addEventListener(INTRO_DONE_EVENT, decide);
  decide();

  return () => {
    stop();
    io?.disconnect();
    mo?.disconnect();
    window.removeEventListener(INTRO_DONE_EVENT, decide);
    stage.classList.remove('bulava-stage-off');
    dollyAnim?.cancel();
    look.style.transform = '';
  };
}
