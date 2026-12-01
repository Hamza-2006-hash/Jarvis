import type { IconName } from "./nav";

const PATHS: Record<IconName | "send" | "plus" | "trash" | "edit" | "history" | "close" | "menu" | "logout" | "search", string> = {
  home: "M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5",
  core: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 3.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z",
  briefcase: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  silk: "M4 16c3-6 6-9 8-9s5 3 8 9M4 16c3 2 13 2 16 0M8 12c2 1 6 1 8 0",
  wallet: "M4 7h14a2 2 0 0 1 2 2v9H4zM4 7l12-3v3M16 13h2",
  check: "M5 12.5 9.5 17 19 7.5",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  calendar: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4",
  team: "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 20c0-3 2.5-5 5-5s5 2 5 5M13 17c.6-1.3 1.8-2 3-2 2.5 0 5 2 5 5",
  memory: "M6 4h12v16H6zM9 8h6M9 12h6M9 16h3",
  settings: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm0-6v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1M5.6 18.4l2.1-2.1m8.6-8.6 2.1-2.1",
  send: "M4 12 20 4l-6 16-2.5-6.5z",
  plus: "M12 5v14M5 12h14",
  trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",
  edit: "M5 19h4L19 9l-4-4L5 15zM13 7l4 4",
  history: "M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4M12 8v4l3 2",
  close: "M6 6l12 12M18 6 6 18",
  menu: "M4 7h16M4 12h16M4 17h16",
  logout: "M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10",
  search: "M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm4.5 10.5L20 20",
};

export type AnyIcon = keyof typeof PATHS;

export function Icon({ name, size = 18, className }: { name: AnyIcon; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
