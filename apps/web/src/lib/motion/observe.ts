/**
 * One IntersectionObserver per margin, shared by every element that watches with it: the
 * reveals, the "How it works" rail, the decoration that pauses off screen and the film
 * players all ask here instead of each making its own observer or reading positions on scroll.
 * Nothing runs between crossings, so a page at rest does no work for them.
 */

type Watcher = (entry: IntersectionObserverEntry) => void;

const shared = new Map<string, { io: IntersectionObserver; watchers: Map<Element, Set<Watcher>> }>();

/**
 * Calls `onChange` with the element's entry each time it crosses the edge of the screen,
 * grown or shrunk by `rootMargin` (and once when it starts watching). Returns the function
 * that stops watching. Without IntersectionObserver (very old browsers) it never calls.
 */
export function watchVisibility(el: Element, onChange: Watcher, rootMargin = '0px'): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => {};
  let group = shared.get(rootMargin);
  if (!group) {
    const watchers = new Map<Element, Set<Watcher>>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) watchers.get(entry.target)?.forEach((watch) => watch(entry));
      },
      { rootMargin },
    );
    group = { io, watchers };
    shared.set(rootMargin, group);
  }
  const { io, watchers } = group;
  let set = watchers.get(el);
  if (!set) {
    set = new Set();
    watchers.set(el, set);
  } else io.unobserve(el);
  set.add(onChange);
  // (Re)observing queues a first entry, so a newcomer on an element already watched hears where it is too.
  io.observe(el);
  let watching = true;
  return () => {
    if (!watching) return;
    watching = false;
    const current = watchers.get(el);
    if (!current) return;
    current.delete(onChange);
    if (!current.size) {
      watchers.delete(el);
      io.unobserve(el);
    }
  };
}

/**
 * Looping decoration on marketing pages: spinning mandalas, drifting light, floating chips, the
 * marquee, the scroll cue, and anything marked `data-ambient`. Off screen, Chrome runs such
 * animations on the main thread (it cannot hand an unpainted element to the compositor), and
 * a few of them kept a page busy while nobody touched it.
 */
export const AMBIENT_SELECTOR = '[data-ambient], .animate-spin-slow, .animate-drift, .animate-float-slow, .animate-ping, .animate-scroll-cue, .marquee-track';

/**
 * Pauses every looping animation in `root` while it is off screen (`data-offscreen`, see
 * globals.css) and lets it run again as it comes back. Returns the clean-up.
 */
export function pauseOffscreen(root: ParentNode = document): () => void {
  const stops = Array.from(root.querySelectorAll<HTMLElement>(AMBIENT_SELECTOR)).map((el) =>
    watchVisibility(
      el,
      (entry) => {
        if (entry.isIntersecting) el.removeAttribute('data-offscreen');
        else el.setAttribute('data-offscreen', '');
      },
      '120px 0px',
    ),
  );
  return () => {
    for (const stop of stops) stop();
    root.querySelectorAll('[data-offscreen]').forEach((el) => el.removeAttribute('data-offscreen'));
  };
}
