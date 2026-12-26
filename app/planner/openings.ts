export const pair = 'take-and-hold-vs-priority-assets-';
export const purge = 'take-and-hold-vs-purge-the-foe-';

export function openingFor(layout: string) {
  if (layout.startsWith(pair)) return 'votann';
  if (layout.startsWith(purge)) return 'custodes';
}

// The old reference pack had Purge A and C in reverse order.
// Select its artwork and matching mask together, preserving the December card number.
export function mapPage(layout: string, page: string) {
  if (layout === purge + 'a') return '14';
  if (layout === purge + 'c') return '12';
  return page;
}

export function openingUrl(layout: string, reserveGuo: boolean) {
  const option = openingFor(layout) === 'custodes' ? '&opponent=custodes' : reserveGuo ? '&opening=guns' : '';
  return '/planner/?army=daemons&layout=' + layout + option;
}

export function openingKey(layout: string, reserveGuo: boolean) {
  return 'deployment-planner:v3:daemons:' + layout + (reserveGuo ? ':guns' : '');
}
