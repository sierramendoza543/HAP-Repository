import type { Metadata } from "next";
import "./globals.css";
import Nav from "@/components/Nav";
import TownSelect from "@/components/TownSelect";

export const metadata: Metadata = {
  title: "Build Now Tracker",
  description: "Where housing projects stall, and why, for towns affected by the Build Now Act.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <div id="app">
          <header id="top">
            <div className="logo">
              <i>B</i>
              <span>Build Now Tracker</span>
            </div>
            <TownSelect />
            <span className="proto">Pilot · Shelton only</span>
          </header>
          <Nav />
          <main id="main">{children}</main>
        </div>
      </body>
    </html>
  );
}
