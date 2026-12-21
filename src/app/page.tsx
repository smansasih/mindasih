import { supabase } from "@/lib/supabase";
import Link from "next/link";
import Image from "next/image";
import AutoTourScroll from "@/components/AutoTourScroll";

export const revalidate = 60;

export default async function GetStartedPage() {
  const { data: config } = await supabase
    .from("app_config")
    .select("hero_bg_url, app_logo_url, school_logo_url, school_name, theme_color")
    .eq("id", 1)
    .single();

  const heroBg = config?.hero_bg_url || "https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=2070&auto=format&fit=crop";
  const appLogo = config?.app_logo_url;
  const schoolLogo = config?.school_logo_url;
  const schoolName = config?.school_name || "SMANSASIH";
  const themeColor = config?.theme_color || "#3b82f6";

  return (
    <main className="min-h-screen bg-slate-50 font-sans selection:bg-blue-500/30">
      <AutoTourScroll />
      
      {/* Hero Section */}
      <section className="relative flex min-h-screen flex-col items-center justify-end overflow-hidden z-0 pb-10 sm:pb-14 lg:pb-16">
        
        {/* Next.js Optimized Background Image */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <Image
            src={heroBg}
            alt="Hero Background"
            fill
            priority
            unoptimized
            quality={85}
            className="object-cover object-center"
          />
          {/* Dark overlay for high text contrast while keeping background clearly visible */}
          <div className="absolute inset-0 bg-slate-950/60" />
        </div>
        
        {/* Navigation / Header overlay */}
        <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 py-4 sm:px-8 sm:py-6 lg:px-12">
          <div className="flex items-center gap-2.5 sm:gap-4">
            {schoolLogo && (
              <div className="relative h-12 w-12 sm:h-16 sm:w-16 flex-shrink-0">
                <Image 
                  src={schoolLogo} 
                  alt="School Logo" 
                  fill
                  unoptimized
                  className="object-contain"
                  sizes="(max-width: 640px) 48px, 64px"
                  priority
                />
              </div>
            )}
            <span className="text-xs sm:text-sm md:text-base font-extrabold uppercase tracking-wider text-white lg:tracking-widest drop-shadow-md">
              {schoolName}
            </span>
          </div>

          <Link
            href="/login"
            className="rounded-full px-4 py-2 sm:px-6 sm:py-2.5 text-xs sm:text-sm font-bold text-white bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 transition-all shadow-md hover:scale-105 active:scale-95"
          >
            Masuk Portal
          </Link>
        </div>

        <div className="relative z-10 flex flex-col items-center px-4 sm:px-6 text-center animate-in fade-in slide-in-from-bottom-8 duration-1000 max-w-4xl mx-auto">
          
          {appLogo && (
            <div className="relative mb-3 sm:mb-3 h-40 w-40 sm:h-32 sm:w-32 md:h-36 md:w-36 drop-shadow-[0_12px_12px_rgba(0,0,0,0.6)]">
              <Image 
                src={appLogo} 
                alt="MINDASIH Logo" 
                fill
                priority
                unoptimized
                className="object-contain"
                sizes="(max-width: 640px) 160px, (max-width: 768px) 128px, 144px"
              />
            </div>
          )}

          <h1 className="text-5xl sm:text-5xl md:text-6xl font-black tracking-tight text-white drop-shadow-[0_6px_6px_rgba(0,0,0,0.8)]">
            MINDASIH
          </h1>
          
          <p className="mt-3 sm:mt-4 max-w-4xl text-base sm:text-sm md:text-base lg:text-lg font-medium leading-relaxed text-slate-100 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] mx-auto px-2 sm:px-4">
            <span className="md:block">Platform digital untuk memetakan pola pikir dan mengembangkan kompetensi warga sekolah</span>{" "}
            <span className="md:block">{schoolName} secara terukur dan sistematis.</span>
          </p>

          <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row gap-3.5 sm:gap-4 w-full sm:w-auto px-4 sm:px-0 max-w-sm sm:max-w-none">
            <Link
              href="/login"
              className="w-full sm:w-auto text-center rounded-full px-8 py-4 sm:py-3.5 text-base sm:text-sm md:text-base font-bold text-white shadow-xl transition-all hover:-translate-y-0.5 active:translate-y-0"
              style={{ backgroundColor: themeColor }}
            >
              Mulai Eksplorasi
            </Link>
            <a
              href="#fitur"
              className="w-full sm:w-auto text-center rounded-full px-8 py-4 sm:py-3.5 text-base sm:text-sm md:text-base font-bold text-white ring-2 ring-white/50 transition-all hover:bg-white/10 active:bg-white/20"
            >
              Pelajari Lebih Lanjut
            </a>
          </div>

          <a
            href="#fitur"
            className="mt-6 text-white/60 hover:text-white transition-colors animate-bounce p-1 hidden sm:inline-block"
            title="Gulir ke bawah"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </a>
        </div>
      </section>

      {/* Features Section */}
      <section id="fitur" className="bg-white py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-base font-bold uppercase tracking-wider" style={{ color: themeColor }}>
              Pendekatan Holistik
            </h2>
            <p className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
              Memahami, Mengukur, dan Mengembangkan
            </p>
            <p className="mt-6 text-lg leading-8 text-slate-600">
              MINDASIH bukan sekadar alat penilaian. Ini adalah ekosistem yang dirancang khusus untuk memandu setiap individu di {schoolName} menuju <strong>Growth Mindset</strong>.
            </p>
          </div>

          <div className="mx-auto mt-16 max-w-2xl sm:mt-20 lg:mt-24 lg:max-w-none">
            <dl className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-16 lg:max-w-none lg:grid-cols-3">
              
              <div className="flex flex-col rounded-3xl bg-slate-50 p-8 ring-1 ring-slate-200 transition-shadow hover:shadow-xl">
                <dt className="flex items-center gap-x-3 text-xl font-bold leading-7 text-slate-900">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl" style={{ backgroundColor: `${themeColor}20`, color: themeColor }}>
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                  Presisi
                </dt>
                <dd className="mt-4 flex flex-auto flex-col text-base leading-7 text-slate-600">
                  <p className="flex-auto">
                    Pemetaan kondisi secara akurat berbasis data dan instrumen terstruktur untuk memperoleh gambaran menyeluruh tentang kebutuhan, potensi, dan kondisi guru, tendik dan siswa.
                  </p>
                </dd>
              </div>

              <div className="flex flex-col rounded-3xl bg-slate-50 p-8 ring-1 ring-slate-200 transition-shadow hover:shadow-xl">
                <dt className="flex items-center gap-x-3 text-xl font-bold leading-7 text-slate-900">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl" style={{ backgroundColor: `${themeColor}20`, color: themeColor }}>
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  Rekomendasi
                </dt>
                <dd className="mt-4 flex flex-auto flex-col text-base leading-7 text-slate-600">
                  <p className="flex-auto">
                    Pengolahan data secara otomatis menjadi insight, prioritas, visualisasi, dan rekomendasi yang relevan sebagai dasar pengambilan keputusan dan penentuan tindak lanjut.
                  </p>
                </dd>
              </div>

              <div className="flex flex-col rounded-3xl bg-slate-50 p-8 ring-1 ring-slate-200 transition-shadow hover:shadow-xl">
                <dt className="flex items-center gap-x-3 text-xl font-bold leading-7 text-slate-900">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl" style={{ backgroundColor: `${themeColor}20`, color: themeColor }}>
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  Supervisi
                </dt>
                <dd className="mt-4 flex flex-auto flex-col text-base leading-7 text-slate-600">
                  <p className="flex-auto">
                    Pelaksanaan supervisi, pembinaan, dan tindak lanjut berdasarkan hasil pemetaan serta rekomendasi untuk mendorong perbaikan dan pengembangan yang berkelanjutan.
                  </p>
                </dd>
              </div>

            </dl>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 py-12 lg:pt-16 lg:pb-6 text-center lg:text-left text-slate-400">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <p className="text-base text-slate-500">
            &copy; {new Date().getFullYear()} Mufazpedia. Seluruh hak cipta dilindungi.
          </p>
        </div>
      </footer>

    </main>
  );
}
