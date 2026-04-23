import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sharp3D — Web 3D Modeling",
  description:
    "A fast, minimal, web-based 3D modeling tool. Sketch, extrude, and design in your browser.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="h-full overflow-hidden">{children}</body>
    </html>
  );
}
