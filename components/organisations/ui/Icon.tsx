/**
 * The portal's icons: outlines from the app's one line-icon set (Newdryve
 * src/native/v2/icons.js, KIT_ICONS, from design/redesign-2026/kit.py), on a
 * 24px grid, drawn in the text colour. No icon fonts, no emoji.
 */

type Part = ["P", string] | ["C", number, number, number] | ["R", number, number, number, number, number];

const ICONS = {
  home: [["P", "M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1v-8z"]],
  phone: [["P", "M6.5 4h3l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2 2A15.5 15.5 0 0 1 4.5 6a2 2 0 0 1 2-2z"]],
  car: [["P", "M5 16.5V12l1.8-4.5A1.5 1.5 0 0 1 8.2 6.5h7.6a1.5 1.5 0 0 1 1.4 1L19 12v4.5"], ["P", "M3.5 12h17"], ["R", 4.5, 16, 3.5, 3, 1], ["R", 16, 16, 3.5, 3, 1], ["P", "M8 16.5h8"]],
  message: [["P", "M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-4.5 3.5V17H6a2 2 0 0 1-2-2V6z"]],
  calendar: [["R", 3.5, 5, 17, 15, 3], ["P", "M3.5 10h17"], ["P", "M8 3v4"], ["P", "M16 3v4"]],
  sync: [["P", "M16 3.5l3.5 3.5-3.5 3.5"], ["P", "M4.5 11.5v-1A3.5 3.5 0 0 1 8 7h11.5"], ["P", "M8 20.5L4.5 17 8 13.5"], ["P", "M19.5 12.5v1A3.5 3.5 0 0 1 16 17H4.5"]],
  users: [["C", 9, 9, 3.3], ["P", "M2.5 19.5c1-3 3.4-4.5 6.5-4.5s5.5 1.5 6.5 4.5"], ["P", "M16 6a3.2 3.2 0 0 1 0 6.2"], ["P", "M18 15.2c1.8.6 3 2 3.6 4.3"]],
  user: [["C", 12, 8.5, 3.8], ["P", "M4.5 20c1.2-3.6 4-5.2 7.5-5.2s6.3 1.6 7.5 5.2"]],
  gift: [["R", 4, 9, 16, 11, 2], ["P", "M4 13h16M12 9v11"], ["P", "M12 9c-1.5-4-6-3.5-5 0M12 9c1.5-4 6-3.5 5 0"]],
  flag: [["P", "M6 21V4"], ["P", "M6 5h11l-2 3.5 2 3.5H6"]],
  clock: [["C", 12, 12, 8.5], ["P", "M12 7.5V12l3 2"]],
  doc: [["P", "M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10.5A.5.5 0 0 1 6.5 20V4a.5.5 0 0 1 .5-.5z"], ["P", "M14 3.5V8h4"], ["P", "M9.5 13h5M9.5 16.5h5"]],
  key: [["C", 8, 15, 3.5], ["P", "M10.5 12.5L19 4M15.5 7.5l2.5 2.5"]],
  settings: [["C", 12, 12, 3], ["P", "M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"]],
  bell: [["P", "M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16z"], ["P", "M10 21h4"]],
  building: [["R", 5, 3.5, 14, 17, 1.5], ["P", "M9 8h1.5M13.5 8H15M9 12h1.5M13.5 12H15M10.5 20.5v-4h3v4"]],
  more: [["C", 5.5, 12, 1.2], ["C", 12, 12, 1.2], ["C", 18.5, 12, 1.2]],
  x: [["P", "M6 6l12 12"], ["P", "M18 6L6 18"]],
  plus: [["P", "M12 5v14"], ["P", "M5 12h14"]],
  check: [["P", "M4 12.5l5 5L20 6.5"]],
  chevron: [["P", "M9.5 5.5L16 12l-6.5 6.5"]],
  back: [["P", "M14.5 5.5L8 12l6.5 6.5"]],
  down: [["P", "M5.5 9.5L12 16l6.5-6.5"]],
  info: [["C", 12, 12, 8.5], ["P", "M12 11v5"], ["P", "M12 8h.01"]],
  alert: [["C", 12, 12, 8.5], ["P", "M12 8v4.5"], ["P", "M12 16h.01"]],
  copy: [["R", 8, 8, 11.5, 11.5, 2.5], ["P", "M5 15.5v-9A2 2 0 0 1 7 4.5h8.5"]],
  search: [["C", 11, 11, 6.5], ["P", "M16 16l4.5 4.5"]],
  send: [["P", "M20.5 3.5L3.5 10.3l6.5 2.7 2.7 6.5 7.8-16z"], ["P", "M10 13l4.5-4.5"]],
  trash: [["P", "M5 7h14"], ["P", "M9.5 7V5h5v2"], ["P", "M7 7l.8 12.5h8.4L17 7"]],
  refresh: [["P", "M19.5 12a7.5 7.5 0 1 1-2.3-5.4"], ["P", "M19.5 4.5v4h-4"]],
  pin: [["P", "M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"], ["C", 12, 10, 2.4]],
  card: [["R", 3, 5.5, 18, 13, 3], ["P", "M3 10h18"], ["P", "M7 15h3"]],
  trending: [["P", "M3.5 17l5.5-5.5 4 4 7.5-8"], ["P", "M15 7.5h5.5V13"]],
  external: [["P", "M6 18L18 6"], ["P", "M9 6h9v9"]],
  menu: [["P", "M4 7h16"], ["P", "M4 12h16"], ["P", "M4 17h16"]],
  signout: [["P", "M14 4.5h3.5A1.5 1.5 0 0 1 19 6v12a1.5 1.5 0 0 1-1.5 1.5H14"], ["P", "M10 8l-4 4 4 4"], ["P", "M6 12h9"]],
} satisfies Record<string, Part[]>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, strokeWidth = 2, className, label }: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
  /** Spoken name; without one the icon is hidden from assistive technology. */
  label?: string;
}) {
  const parts = ICONS[name] as Part[];
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className ?? ""}`}
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
      aria-label={label}
      focusable="false"
    >
      {parts.map((part, i) => {
        if (part[0] === "P") return <path key={i} d={part[1]} />;
        if (part[0] === "C") return <circle key={i} cx={part[1]} cy={part[2]} r={part[3]} />;
        return <rect key={i} x={part[1]} y={part[2]} width={part[3]} height={part[4]} rx={part[5]} />;
      })}
    </svg>
  );
}
