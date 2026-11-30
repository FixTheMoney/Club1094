import "./globals.css";
import { themeScript } from "@/lib/themeScript";
import { PrefsProvider } from "@/components/Prefs";

export const metadata = {
  title: "My Dashboard",
  description: "Personal hub and business metrics",
};

export default function RootLayout({ children }) {
  return (
    // suppressHydrationWarning: the theme script sets data-theme/lang before React loads
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <PrefsProvider>{children}</PrefsProvider>
      </body>
    </html>
  );
}
