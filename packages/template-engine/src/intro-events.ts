/**
 * The page's opening tells the rest of the page what it does through window events. The names live in this module
 * of their own, so the client pieces that only listen (the music button, section entrances, the stage rig) never
 * bundle the openings themselves.
 */

/** Fired when the guest opens the invitation (a user gesture), e.g. to start music. */
export const INTRO_OPEN_EVENT = 'bulava:intro-open';

/** Fired when an opening has finished and the invitation is open (a stage opening: on the hero's rest pose). */
export const INTRO_DONE_EVENT = 'bulava:intro-done';
