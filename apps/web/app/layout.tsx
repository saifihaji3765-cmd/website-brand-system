import type { ReactNode } from "react";

export const metadata = {
  title: "Website Brand System — Foundation",
  description: "Phase 1 engineering foundation. No public brand content is enabled yet.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
