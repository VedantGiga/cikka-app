/**
 * While the OS fingerprint / PIN dialog is open (and for a moment after it closes) Android fires bursts of
 * AppState 'inactive' / 'background' / 'active'. Anything that reacts to those events (privacy shield, nav-bar
 * restyle, data refreshes) must ignore them, otherwise the whole UI re-renders and flickers.
 */
let busyUntil = 0;
export const markSystemPromptBusy = (ms: number) => { busyUntil = Math.max(busyUntil, Date.now() + ms); };
export const clearSystemPromptBusy = (graceMs = 1500) => { busyUntil = Date.now() + graceMs; };
export const isSystemPromptBusy = () => Date.now() < busyUntil;
