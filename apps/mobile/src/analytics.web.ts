import {useEffect} from 'react';
import {usePathname} from 'expo-router';
import {ANALYTICS_HOST, GOATCOUNTER_ENDPOINT, GOATCOUNTER_SCRIPT} from './analytics-config';

type Hit = {path: string; referrer: string};
type GoatCounter = {no_onload?: boolean; count?: (hit: Hit) => void};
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
  window.goatcounter = Object.assign(window.goatcounter ?? {}, {no_onload: true});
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

let last: string | null = null;

/** Counts the entry visit (with campaign tags) once, then each pathname change with the previous route as referrer. */
export function useWebAnalytics() {
  const pathname = usePathname();
  useEffect(() => {
    if (!entry || pathname === last) return;
    send(last === null ? entry : {path: pathname, referrer: location.origin + last});
    last = pathname;
  }, [pathname]);
}
