import { useEffect, useState } from 'react';

// Whose goods the business distributes. Britannia businesses upload Britannia's own exports and only see
// sales and stock: no money received, money to collect, GST, or settled/unsettled bills. A business with both
// companies' goods switches between them (top of every page): the whole app then shows that company's data only,
// as if it were a business of that company alone.
export const COMPANIES = [['cadbury', 'Cadbury'], ['britannia', 'Britannia'], ['both', 'Cadbury and Britannia']];
export const COMPANY_NAME = Object.fromEntries(COMPANIES);
export const BRANDS = [['cadbury', 'Cadbury'], ['britannia', 'Britannia']];

// ---- which company a business with both is looking at (kept for the next visit) ----
const KEY = 'dr_brand';
let chosen = (() => { try { return localStorage.getItem(KEY) === 'britannia' ? 'britannia' : 'cadbury'; } catch { return 'cadbury'; } })();
let both = false;
const listeners = new Set();
/** Called with the signed-in person on every render of the app: only a business with both companies switches. */
export const syncBrand = user => { both = user?.company === 'both'; };
/** The company the reports are showing ('cadbury' | 'britannia'), or null for a business of one company. */
export const activeBrand = () => (both ? chosen : null);
export function setBrand(v) {
  chosen = v === 'britannia' ? 'britannia' : 'cadbury';
  try { localStorage.setItem(KEY, chosen); } catch { /* private mode */ }
  listeners.forEach(f => f());
}
/** Re-renders the component when the company is switched. */
export function useBrand() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick(n => n + 1); listeners.add(f); return () => listeners.delete(f); }, []);
  return activeBrand();
}

/** The company whose data is on screen: the one switched to, else the business's own. */
export const companyShown = user => (user?.company === 'both' ? chosen : user?.company);
/** Britannia's data is on screen (a Britannia business, or a business with both switched to Britannia). */
export const isBritannia = user => companyShown(user) === 'britannia';
const BRITANNIA_HIDDEN = ['/collections', '/outstanding', '/gst'];
/** Whether the menu has the page at this address for what is on screen. */
export const hasPage = (user, to) => !(isBritannia(user) && BRITANNIA_HIDDEN.includes(to));
