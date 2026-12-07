import { h } from 'vue'

// Componentes funcionais de ícones SVG.
// Atributos SVG usam kebab-case pois são aplicados via setAttribute.

const strokeIcon = (size, sw, children) =>
  h(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': sw,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    },
    children
  )

const path = (d) => h('path', { d })
const line = (x1, y1, x2, y2) => h('line', { x1, y1, x2, y2 })
const circle = (cx, cy, r) => h('circle', { cx, cy, r })
const rect = (x, y, width, height, rx) => h('rect', { x, y, width, height, rx })
const polyline = (points) => h('polyline', { points })

export function BrandLogo({ size = 24 } = {}) {
  const corner = (d) =>
    h('path', {
      d,
      stroke: '#D58C4F',
      'stroke-width': 3,
      'stroke-linecap': 'round',
    })
  return h(
    'svg',
    { width: size, height: size, viewBox: '0 0 48 48', fill: 'none', 'aria-hidden': 'true' },
    [
      corner('M12 17V13.5C12 12.6716 12.6716 12 13.5 12H17'),
      corner('M31 12H34.5C35.3284 12 36 12.6716 36 13.5V17'),
      corner('M12 31V34.5C12 35.3284 12.6716 36 13.5 36H17'),
      corner('M31 36H34.5C35.3284 36 36 35.3284 36 34.5V31'),
      h('circle', { cx: 24, cy: 21, r: 4.5, stroke: '#F7F0E5', 'stroke-width': 2.5 }),
      h('path', {
        d: 'M16.5 32C17.8 28.8 20.6 27 24 27C27.4 27 30.2 28.8 31.5 32',
        stroke: '#8DAD79',
        'stroke-width': 2.7,
        'stroke-linecap': 'round',
      }),
    ]
  )
}

export function IconScanFace({ size = 18 } = {}) {
  return strokeIcon(size, 1.9, [
    path('M3 7V5a2 2 0 0 1 2-2h2'),
    path('M17 3h2a2 2 0 0 1 2 2v2'),
    path('M21 17v2a2 2 0 0 1-2 2h-2'),
    path('M7 21H5a2 2 0 0 1-2-2v-2'),
    path('M8 14s1.5 2 4 2 4-2 4-2'),
    path('M9 9h.01'),
    path('M15 9h.01'),
  ])
}

export function IconUserPlus({ size = 18 } = {}) {
  return strokeIcon(size, 1.9, [
    path('M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'),
    circle(9, 7, 4),
    line(19, 8, 19, 14),
    line(22, 11, 16, 11),
  ])
}

export function IconDashboard({ size = 18 } = {}) {
  return strokeIcon(size, 1.9, [
    rect(3, 3, 7, 9, 1.5),
    rect(14, 3, 7, 5, 1.5),
    rect(14, 12, 7, 9, 1.5),
    rect(3, 16, 7, 5, 1.5),
  ])
}

export function IconChart({ size = 18 } = {}) {
  return strokeIcon(size, 1.9, [
    path('M3 3v18h18'),
    path('M18 17V9'),
    path('M13 17V5'),
    path('M8 17v-3'),
  ])
}

export function IconLogin({ size = 22 } = {}) {
  return strokeIcon(size, 2, [
    path('M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4'),
    polyline('10 17 15 12 10 7'),
    line(15, 12, 3, 12),
  ])
}

export function IconChevronLeft({ size = 18 } = {}) {
  return strokeIcon(size, 2, [polyline('15 18 9 12 15 6')])
}

export function IconChevronRight({ size = 18 } = {}) {
  return strokeIcon(size, 2, [polyline('9 18 15 12 9 6')])
}

export function IconMail({ size = 18 } = {}) {
  return strokeIcon(size, 1.9, [
    rect(2, 4, 20, 16, 2),
    path('m22 7-8.5 5.5a2 2 0 0 1-2 0L3 7'),
  ])
}

export function IconLock({ size = 18 } = {}) {
  return strokeIcon(size, 1.9, [
    rect(3, 11, 18, 10, 2),
    path('M7 11V7a5 5 0 0 1 10 0v4'),
  ])
}

export function IconLogout({ size = 22 } = {}) {
  return strokeIcon(size, 2, [
    path('M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4'),
    polyline('16 17 21 12 16 7'),
    line(21, 12, 9, 12),
  ])
}

export function IconCheckCircle({ size = 18 } = {}) {
  return strokeIcon(size, 2, [
    circle(12, 12, 10),
    path('m9 12 2 2 4-4'),
  ])
}

export function IconAlertCircle({ size = 18 } = {}) {
  return strokeIcon(size, 2, [
    circle(12, 12, 10),
    line(12, 8, 12, 12),
    line(12, 16, 12.01, 16),
  ])
}

export function IconCamera({ size = 18 } = {}) {
  return strokeIcon(size, 1.9, [
    path('M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z'),
    circle(12, 13, 3),
  ])
}

export function IconCameraOff({ size = 22 } = {}) {
  return strokeIcon(size, 1.9, [
    line(2, 2, 22, 22),
    path('M7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16'),
    path('M9.5 4h5L17 7h3a2 2 0 0 1 2 2v7.5'),
    path('M14.121 15.121A3 3 0 1 1 9.88 10.88'),
  ])
}

export function IconEye({ size = 20 } = {}) {
  return strokeIcon(size, 2, [
    path('M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z'),
    circle(12, 12, 3),
  ])
}

export function IconUsers({ size = 18 } = {}) {
  return strokeIcon(size, 1.9, [
    path('M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'),
    circle(9, 7, 4),
    path('M22 21v-2a4 4 0 0 0-3-3.87'),
    path('M16 3.13a4 4 0 0 1 0 7.75'),
  ])
}

export function IconClock({ size = 18 } = {}) {
  return strokeIcon(size, 1.9, [
    circle(12, 12, 10),
    polyline('12 6 12 12 16 14'),
  ])
}

export function IconRefresh({ size = 16 } = {}) {
  return strokeIcon(size, 2, [
    path('M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8'),
    path('M3 3v5h5'),
    path('M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16'),
    path('M16 16h5v5'),
  ])
}

export function IconSearch({ size = 16 } = {}) {
  return strokeIcon(size, 2, [
    circle(11, 11, 8),
    path('m21 21-4.3-4.3'),
  ])
}

export function IconTrash({ size = 15 } = {}) {
  return strokeIcon(size, 1.9, [
    path('M3 6h18'),
    path('M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6'),
    path('M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2'),
  ])
}

export function IconDownload({ size = 16 } = {}) {
  return strokeIcon(size, 2, [
    path('M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'),
    polyline('7 10 12 15 17 10'),
    line(12, 15, 12, 3),
  ])
}

export function IconShieldCheck({ size = 16 } = {}) {
  return strokeIcon(size, 2, [
    path('M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10'),
    path('m9 12 2 2 4-4'),
  ])
}
