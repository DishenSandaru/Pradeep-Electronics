const paths = {
  chip: "M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4",
  speaker:
    "M6 3h12v18H6zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM12 6.5h.01M12 13.5h.01",
  fan: "M12 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM12 10.5c-3-2-3-7 0-7.500 3 .5 3 5.500 0 7.500zM13.300 12.750c3.200-1.600 7.500.9 6.500 3.750-1.900 2.350-6.200-.15-6.500-3.750zM10.700 12.750c-.3 3.600-4.600 6.100-6.500 3.750-1-2.850 3.300-5.350 6.500-3.750z",
  appliance: "M4 5h16v14H4zM7 8h7v8H7zM17 9h.01M17 12h.01M17 15h.01",
  plug: "M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4",
  keyboard: "M3 7h18v10H3zM7 10.500h.01M10.500 10.500h.01M14 10.500h.01M17.500 10.500h.01M8 14h8",
  truck:
    "M3 6h11v10H3zM14 10h4l3 3v3h-7M7.500 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17.500 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  store: "M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-6h4v6",
  bank: "M4 9l8-5 8 5zM6 9v8M10 9v8M14 9v8M18 9v8M4 20h16",
  cart: "M3 4h2.500l2 11h10l2-8H6.300M9 20h.01M16.500 20h.01",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.500 4.500",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6L6 18",
  arrow: "M4 12h16M14 6l6 6-6 6",
  box: "M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9",
  check: "M5 12.500l4.500 4.500L19 7.500",
  mail: "M3 6h18v12H3zM3 7l9 6.500L21 7",
  pin: "M12 21c4.500-5 7-8.300 7-11.500a7 7 0 0 0-14 0C5 12.700 7.500 16 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  chat: "M4 5h16v11H10l-5 4v-4H4z",
} as const;

export type IconName = keyof typeof paths;

export default function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d={paths[name]} />
    </svg>
  );
}
