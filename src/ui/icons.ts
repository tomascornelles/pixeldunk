export type IconName = "ball" | "trophy" | "play" | "pause" | "home" | "refresh" | "check" | "alert" | "timer" | "shuffle" | "plus";

const paths: Record<IconName, string> = {
  ball: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6c4.2 2.2 8.6 6.6 10.8 10.8M18.4 5.6C14.2 7.8 9.8 12.2 7.6 16.4M3.3 10.3c5.8 2.7 11.6 2.7 17.4 0M3.3 13.7c5.8-2.7 11.6-2.7 17.4 0"/>',
  trophy: '<path d="M8 4h8v4a4 4 0 0 1-8 0V4Z"/><path d="M8 6H5v2a4 4 0 0 0 4 4M16 6h3v2a4 4 0 0 1-4 4M12 12v5m-4 3h8m-7-3h6v3H9v-3Z"/>',
  play: '<path d="m8 5 11 7-11 7V5Z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  home: '<path d="m3 11 9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-9Z"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.8-2L20 12M4 12l2.6 5a7 7 0 0 0 11.8-2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  alert: '<path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v5m0 3h.01"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6m-3 0v3"/>',
  shuffle: '<path d="m16 3 5 4-5 4M3 7h3c5 0 7 10 12 10h3m-5-4 5 4-5 4M3 17h3c1.5 0 2.7-1.1 3.8-2.6M13.2 9.6C14.3 8 15.4 7 17 7h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};

/** Iconos SVG inline, sin assets externos ni dependencia de fuentes de iconos. */
export function icon(name: IconName, size = 24): string {
  return `<svg class="ui-icon" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[name]}</svg>`;
}
