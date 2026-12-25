const PATHS = {
  home: 'M4.5 4.5h5v5h-5zM14.5 4.5h5v5h-5zM4.5 14.5h5v5h-5zM14.5 14.5h5v5h-5z',
  spark: 'M12 3l2.2 6.3L21 12l-6.8 2.7L12 21l-2.2-6.3L3 12l6.8-2.7z',
  chat: 'M4 5h16v11H9l-5 4z',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4 4-6 8-6s7 2 8 6',
  case: 'M4 8h16v12H4zM9 8V4h6v4M4 13h16',
  people: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20c.8-3.6 3.5-5.5 7-5.5s6.2 1.9 7 5.5M16 4.5a3.5 3.5 0 010 6.5M18 14.8c2.2.7 3.5 2.5 4 5.2',
  chart: 'M5 20V11M12 20V4M19 20v-6',
  gear: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  heart: 'M12 20S3 14.5 3 8.8A4.8 4.8 0 0112 6a4.8 4.8 0 019 2.8C21 14.5 12 20 12 20z',
  star: 'M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6L3.2 9.4l6.1-.8z',
  cross: 'M6 6l12 12M18 6L6 18',
  undo: 'M9 7L4 12l5 5M4 12h11a5 5 0 010 10',
  back: 'M15 5l-7 7 7 7',
  filter: 'M4 7h16M7 12h10M10 17h4',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  calendar: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4',
  more: 'M6 12h.01M12 12h.01M18 12h.01',
  send: 'M21 4L3 11l7 3 3 7z',
  play: 'M8 5l11 7-11 7z',
  share: 'M12 3v13M7 8l5-5 5 5M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6',
  bell: 'M18 9a6 6 0 10-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9zM10 21h4',
  sound: 'M11 5L6 9H3v6h3l5 4zM15.500 9a4 4 0 010 6M18.500 6a8 8 0 010 12',
  muted: 'M11 5L6 9H3v6h3l5 4zM16 9l6 6M22 9l-6 6',
  info: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v6M12 7h.01',
  smile: 'M12 3a9 9 0 100 18 9 9 0 000-18zM8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4',
  upload: 'M12 16V4M7 9l5-5 5 5M4 17v3h16v-3',
}

export type IconName = keyof typeof PATHS

export default function Icon({ name, className = 'w-5 h-5', fill = false }: { name: IconName; className?: string; fill?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d={PATHS[name]} />
    </svg>
  )
}
