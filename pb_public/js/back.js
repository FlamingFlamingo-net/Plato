// back.js — a page's "back" link follows where the user came from (owner, 2026-12-12: Plantillas opened from Catálogo must go back
// to Catálogo, from a patient back to that patient). Uses the previous page of this app (document.referrer, same origin only);
// opened directly (bookmark, new tab) or from outside the app → the page's own default link stays.
const PAGES = [
  [/^\/home\.html$/, (u) => (u.searchParams.get('tab') === 'catalog' ? 'Catálogo' : 'Inicio')],
  [/^\/patients\.html$/, () => 'Mis pacientes'],
  [/^\/patient\.html$/, () => 'Paciente'],
  [/^\/agenda\.html$/, () => 'Agenda'],
  [/^\/dishes\.html$/, () => 'Recetas'],
  [/^\/ingredients\.html$/, () => 'Ingredientes'],
  [/^\/meal-plans\.html$/, () => 'Planes de comidas'],
  [/^\/settings\.html$/, () => 'Ajustes'],
];

export function backFromReferrer(link) {
  if (!link || !document.referrer) return;
  let from;
  try { from = new URL(document.referrer); } catch { return; }
  if (from.origin !== location.origin || from.pathname === location.pathname) return;
  const hit = PAGES.find(([re]) => re.test(from.pathname));
  if (!hit) return;
  link.href = from.pathname + from.search;
  const label = hit[1](from);
  const icon = link.querySelector('svg');
  link.replaceChildren(...(icon ? [icon] : []), label);
}
