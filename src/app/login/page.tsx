import { supabase } from "@/lib/supabase";
import LoginForm from "./LoginForm";
import Image from "next/image";

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  // Fetch global config
  const { data: config } = await supabase
    .from("app_config")
    .select("school_name, app_logo_url, theme_color, login_bg_url")
    .eq("id", 1)
    .single();

  const schoolName = config?.school_name || "SMANSASIH";
  const appLogo = config?.app_logo_url;
  // Default theme color based on user request #012f5b
  const themeColor = config?.theme_color || "#012f5b";
  const loginBg = config?.login_bg_url;

  return (
    <main 
      className="relative flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-6 overflow-hidden transition-colors duration-500"
      style={{ "--theme-color": themeColor } as React.CSSProperties}
    >
            {/* Background Image if available */}
      {loginBg && (
        <div className="absolute inset-0 z-0 pointer-events-none">
          <Image 
            src={loginBg} 
            alt="Background Login" 
            fill 
            priority
            unoptimized
            quality={85}
            className="object-cover object-center opacity-40 dark:opacity-25" 
          />
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" />
        </div>
      )}

      {/* Background Gradient Orbs (Polos Dominasi Tema) */}
      <div 
        className="pointer-events-none absolute -left-40 top-0 h-96 w-96 rounded-full blur-3xl opacity-30 dark:opacity-20" 
        style={{ backgroundColor: themeColor }} 
      />
      <div 
        className="pointer-events-none absolute right-0 bottom-0 h-96 w-96 rounded-full blur-3xl opacity-30 dark:opacity-20" 
        style={{ backgroundColor: themeColor }} 
      />

      <div className="relative z-10 w-full max-w-md animate-in fade-in zoom-in-95 duration-700">
        
        <div className="mb-6 flex flex-col items-center text-center">
          {appLogo && (
            <img 
              src={appLogo} 
              alt="Logo" 
              loading="eager"
              decoding="async"
              className="mb-0 h-24 md:h-32 w-auto object-contain drop-shadow-xl" 
            />
          )}
          
          <h1 className="text-4xl font-extrabold tracking-tight text-[var(--theme-color)] dark:text-white drop-shadow-sm leading-none">
            MINDASIH
          </h1>
          
          <p className="mt-1 text-sm font-bold uppercase tracking-widest text-[var(--theme-color)] dark:text-white opacity-90">
            {schoolName}
          </p>
        </div>

        {/* Card Login */}
        <div 
          className="overflow-hidden rounded-3xl p-8 border border-slate-200 dark:border-white/10 shadow-2xl transition-colors duration-500 bg-white/80 backdrop-blur-xl dark:bg-[var(--theme-color)]"
        >
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-[var(--theme-color)] dark:text-white">
              Selamat Datang
            </h2>
            <p className="mt-2 text-sm font-medium opacity-90 text-[var(--theme-color)] dark:text-white/80">
              Masukkan username dan password Anda
            </p>
          </div>

          <LoginForm themeColor={themeColor} />
        </div>

        <p className="mt-8 text-center text-xs text-slate-500 dark:text-slate-400">
          MINDASIH · {schoolName}
        </p>
      </div>
    </main>
  );
}
