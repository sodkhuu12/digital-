import type { SVGProps } from "react";

const base = (p: SVGProps<SVGSVGElement>) => ({
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  ...p,
});

export const icons = {
  dashboard: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>,
  calendar: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><rect x="3" y="4.5" width="18" height="16.5" rx="2.5" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4" /></svg>,
  bed: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M3 18V6M21 18v-5a3 3 0 0 0-3-3h-8v6M3 14h18M3 18h18" /><circle cx="6.5" cy="11" r="1.5" /></svg>,
  pos: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><rect x="4" y="2.5" width="16" height="19" rx="2.5" /><path d="M8 7h8M8 11h2M12 11h2M8 15h2M12 15h2M16 11v4" /></svg>,
  chart: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M3 3v18h18" /><path d="M7 15l4-4 3 3 5-6" /></svg>,
  box: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M21 8 12 3 3 8l9 5 9-5ZM3 8v8l9 5 9-5V8M12 13v8" /></svg>,
  users: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18.5 20a6.5 6.5 0 0 0-2.5-5.1" /></svg>,
  settings: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></svg>,
  store: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M3 9.5 4.5 4h15L21 9.5M3 9.5a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M5 12v8h14v-8M10 20v-5h4v5" /></svg>,
  logout: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M15 17l5-5-5-5M20 12H9M12 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7" /></svg>,
  menu: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M4 7h16M4 12h16M4 17h16" /></svg>,
  desk: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M3 10h18M5 10v10M19 10v10M8 6h8l1 4H7l1-4Z" /><path d="M10 14h4" /></svg>,
  guest: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5" /><path d="M17.5 4.5l1 1 2-2" /></svg>,
  broom: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M14 4l6 6M12.5 5.5l6 6-3 3-6-6 3-3Z" /><path d="M9.5 8.5 4 20l11.5-5.5" /><path d="M7 15l2 2" /></svg>,
  wallet: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><rect x="3" y="6" width="18" height="14" rx="2.5" /><path d="M3 10h18M16 15h2M7 6V4.5h10V6" /></svg>,
  tag: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M3 12V4h8l10 10-8 8L3 12Z" /><circle cx="7.5" cy="8.5" r="1.5" /></svg>,
  stock: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M3 8l9-5 9 5v8l-9 5-9-5V8Z" /><path d="M3 8l9 5 9-5M12 13v8" /></svg>,
  wrench: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5a4 4 0 0 1-2-2Z" /><path d="M14.5 6.5 17 4l3 3-2.5 2.5" /></svg>,
  report: (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M6 3h9l4 4v14H6V3Z" /><path d="M14 3v5h5M9 17v-3M12 17v-5M15 17v-2" /></svg>,
};
export type IconName = keyof typeof icons;
