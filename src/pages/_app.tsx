import { Inter, Fira_Code } from "next/font/google";
import Layout from "@/components/layout";
import { SessionProvider } from "next-auth/react";
import { AppProps } from "next/app";
import Head from "next/head";
import TimeAgo from "javascript-time-ago";
import en from "javascript-time-ago/locale/en";

import { Toaster } from "sileo";

import "../styles/globals.css";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import FallbackUI from "@/components/FallbackUI";
import { TooltipProvider } from "@/components/ui/tooltip";

const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const fontMono = Fira_Code({
  subsets: ["latin"],
  variable: "--font-mono",
});

TimeAgo.addLocale(en);

function App({ Component, pageProps }: AppProps) {
  return (
    <div className={`${fontSans.variable} ${fontMono.variable} font-sans antialiased`}>
      <Head>
        <link rel="icon" type="image/png" href="/favicon.png" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"
        />
        <title>HPrime EMS | Personnel Registry</title>
      </Head>

      <SessionProvider session={pageProps.session}>
        <ErrorBoundary fallback={<FallbackUI />}>
          <TooltipProvider>
            <Layout>
              <Component {...pageProps} />
            </Layout>
          </TooltipProvider>
        </ErrorBoundary>

        <Toaster 
          position="top-right" 
          options={{
            fill: "#ffffff", // Pure White Minimalist
            roundness: 24,
            autopilot: {
              expand: 400,
              collapse: 5000,
            },
            styles: {
              title: "text-[14px]! font-black! tracking-tight! text-slate-900! drop-shadow-none!",
              description: "text-[11px]! font-bold! text-slate-600! tracking-wide! leading-relaxed!",
              badge: "bg-primary/10! text-primary! font-black! text-[10px]! uppercase! border! border-primary/20!",
              button: "bg-muted! hover:bg-muted/80! text-slate-900! font-bold! border! border-border!",
            },
          }}
        />
      </SessionProvider>
    </div>
  );
}

export default App;
