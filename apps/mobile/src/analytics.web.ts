import {useEffect} from 'react';
import {usePathname} from 'expo-router';
import {ANALYTICS_HOST, GOATCOUNTER_ENDPOINT, GOATCOUNTER_SCRIPT} from './analytics-config';
import {player} from './player';

type Hit = {path: string; referrer?: string; title?: string; event?: boolean};
type GoatCounter = {no_onload?: boolean; no_events?: boolean; count?: (hit: Hit) => void};
declare global { interface Window { goatcounter?: GoatCounter } }

const CAMPAIGN = ['utm_source', 'utm_medium', 'utm_campaign'];
const enabled = typeof window !== 'undefined' && window.location.hostname === ANALYTICS_HOST;

/** Entry path and referrer, captured at module load before Expo Router can rewrite the URL. Keeps only campaign tags. */
const entry: Hit | null = enabled ? (() => {
  const query = new URLSearchParams(location.search); const kept = new URLSearchParams();
  for (const key of CAMPAIGN) { const value = query.get(key); if (value) kept.set(key, value); }
  const search = kept.toString();
  return {path: location.pathname + (search ? `?${search}` : ''), referrer: document.referrer};
})() : null;

const queue: Hit[] = [];
const flush = () => { const count = window.goatcounter?.count; if (count) queue.splice(0).forEach(hit => count(hit)); };
const send = (hit: Hit) => { queue.push(hit); flush(); };

/** Reuses the tag from +html when present; injects it otherwise. Visits are counted manually, never on load. */
function load() {
  // no_events: the prerendered landing counts its own clicks (React removes those nodes before count.js could bind them).
  window.goatcounter = Object.assign(window.goatcounter ?? {}, {no_onload: true, no_events: true});
  if (window.goatcounter.count) return;
  let script = document.querySelector<HTMLScriptElement>('script[data-goatcounter]');
  if (!script) {
    script = document.createElement('script');
    script.async = true; script.src = GOATCOUNTER_SCRIPT; script.dataset.goatcounter = GOATCOUNTER_ENDPOINT;
    document.head.appendChild(script);
  }
  script.addEventListener('load', flush);
}
if (entry) load();

/** Anonymous, cookie-less event (e.g. `play`). Ignored outside the production host. */
export function trackEvent(name: string) {
  if (entry) send({path: name, title: name, event: true});
}

let last: string | null = null;
let played: string | null = null;

/** Counts `play` once per station selection: when a newly selected station first reaches the playing state. */
const watchPlays = () => player.subscribe(() => {
  const {station, state} = player.getSnapshot();
  if (!station || state === 'idle') { played = null; return; }
  if (state === 'playing' && played !== station.id) { played = station.id; trackEvent('play'); }
});

/** Counts the entry visit (with campaign tags) once, then each pathname change with the previous route as referrer. */
export function useWebAnalytics() {
  const pathname = usePathname();
  useEffect(() => {
    if (!entry || pathname === last) return;
    send(last === null ? entry : {path: pathname, referrer: location.origin + last});
    last = pathname;
  }, [pathname]);
  useEffect(() => entry ? watchPlays() : undefined, []);
}
