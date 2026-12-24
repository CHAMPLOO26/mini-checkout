const paths = {
  search: 'M20.5 20.5 16 16 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Z',
  bag: 'M4 7h16l1 14H3L4 7ZM8 9V6a4 4 0 0 1 8 0v3',
  cart: 'M2 3h2.7l3 13h11l2.8-9H6 M10 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0 M19 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
  heart: 'M20.8 4.9a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.3a5.5 5.5 0 0 0 0-7.8Z',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  tent: 'm10 3 11 18H3L14 3M8 21l4-7 4 7',
  pack: 'M9 5V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1 M10 5h4a6 6 0 0 1 6 6v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9a6 6 0 0 1 6-6Z M8 22v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6 M10 9h4 M8 17h8',
  boot: 'M3 4h8l1.5 7 3 2.5 4 1.5a3 3 0 0 1 2 3v2H3z M3 17h18 M9 8l2.5-.5 M10 11.5l2.5-.5 M13 15l1.5-2',
  bottle: 'M9 2h6v4H9z M9 6v1.5L6 11v9a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-9l-3-3.5V6 M6 13h12 M6 18h12',
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM16.5 7.5 14 14l-6.5 2.5L10 10z',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  back: 'M20 12H4m6 6-6-6 6-6',
  down: 'm6 9 6 6 6-6',
  sort: 'M8 20V4L4 8m4-4 4 4 M16 4v16l-4-4m4 4 4-4',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  close: 'm6 6 12 12M18 6 6 18',
  trash: 'M3 6h18M9 6V3h6v3 M6 6l1 15h10l1-15M10 10v7m4-7v7',
  truck: 'M2 17V5h13v12H9M2 17h2m11 0h1m4 0h2v-5l-3-4h-4M9 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM21 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  check: 'm4 12 5 5L20 6',
  box: 'm3 7 9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10 M7.5 4.5l9 5',
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20, filled = false }: {
  name: IconName; size?: number; filled?: boolean;
}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
