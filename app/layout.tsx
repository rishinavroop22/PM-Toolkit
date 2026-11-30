import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Providers } from "@/components/shell/Providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "PM Toolkit",
  description:
    "Estimate, schedule, plan risks for, track and measure software projects — FP, COCOMO-II, CPM, EVA and RMMM in one tool.",
};

// Runs before paint so the stored theme applies without a flash. Dark is the default.
const themeScript = `(function(){try{var s=JSON.parse(localStorage.getItem('pm-toolkit')||'{}');if(s&&s.state&&s.state.theme==='light'){document.documentElement.classList.remove('dark');}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
