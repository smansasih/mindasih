import { supabase } from "@/lib/supabase";
import Link from "next/link";
import Image from "next/image";
import AutoTourScroll from "@/components/AutoTourScroll";

export const revalidate = 60;

export default async function GetStartedPage() {
  const { data: config } = await supabase
    .from("app_config")
    .select("*")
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
      <section className="relative flex min-h-[90vh] flex-col items-center justify-center overflow-hidden">
        
        {/* Next.js Optimized Background Image */}
        <Image
          src={heroBg}
          alt="Hero Background"
          fill
          priority
          quality={75}
          className="absolute inset-0 object-cover object-center -z-20"
        />

        {/* Solid dark overlay for extremely high text contrast */}
        <div className="absolute inset-0 bg-slate-950/75 -z-10" />
        
        {/* Navigation / Header overlay */}
        <div className="absolute top-0 left-0 right-0 z-20 flex items-center px-4 py-4 sm:px-6 sm:py-6 lg:px-12">
          <div className="flex items-center gap-3 sm:gap-4">
            {schoolLogo && (
              <div className="relative h-16 w-16 sm:h-20 sm:w-20">
                <Image 
                  src={schoolLogo} 
                  alt="School Logo" 
                  fill
                  className="object-contain"
                  sizes="(max-width: 640px) 64px, 80px"
                  priority
                />
              </div>
            )}
            <span className="text-sm font-extrabold uppercase tracking-wider text-white sm:text-base lg:tracking-widest">
              {schoolName}
            </span>
          </div>
        </div>

        <div className="relative z-10 flex flex-col items-center px-4 text-center animate-in fade-in slide-in-from-bottom-8 duration-1000 max-w-4xl mx-auto mt-24">
          
          {appLogo && (
            <div className="relative mb-1 h-40 w-40 md:h-48 md:w-48 drop-shadow-[0_10px_10px_rgba(0,0,0,0.5)]">
              <Image 
                src={appLogo} 
                alt="MINDASIH Logo" 
                fill
                priority
                className="object-contain"
                sizes="(max-width: 768px) 160px, 192px"
              />
            </div>
          )}

          <h1 className="text-5xl font-black tracking-tight text-white sm:text-7xl drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)]">
            MINDASIH
          </h1>
          
          <div className="mt-6 flex w-full max-w-full flex-wrap justify-center gap-x-2 gap-y-1.5 text-[10px] font-bold tracking-wide text-white sm:gap-x-4 sm:gap-y-2 sm:text-xs md:text-sm lg:text-base drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
            <span className="whitespace-nowrap">?? Mindset</span>
            <span className="whitespace-nowrap">? Innovation</span>
            <span className="whitespace-nowrap">?? Nurturing</span>
            <span className="whitespace-nowrap">?? Development</span>
            <span className="whitespace-nowrap">?? Achievement</span>
            <span className="whitespace-nowrap">?? Synergy</span>
            <span className="whitespace-nowrap">??? Integrity</span>
            <span className="whitespace-nowrap">?? Harmony</span>
          </div>
          
          <p className="mt-6 max-w-5xl text-base font-medium leading-relaxed text-slate-100 sm:text-lg lg:text-xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] mx-auto flex flex-col items-center">
            <span className="md:whitespace-nowrap">Platform digital untuk memetakan pola pikir dan mengembangkan kompetensi warga sekolah</span>
            <span className="md:whitespace-nowrap">SMA Negeri 1 Sumberasih secara terukur dan sistematis.</span>
          </p>

          <div className="mt-12 flex flex-col sm:flex-row gap-4">
            <Link
              href="/login"
              className="rounded-full px-8 py-4 text-lg font-bold text-white shadow-xl transition-all hover:-translate-y-1"
              style={{ backgroundColor: themeColor }}
            >
              Mulai Eksplorasi
            </Link>
            <a
              href="#fitur"
              className="rounded-full px-8 py-4 text-lg font-bold text-white ring-2 ring-white/50 transition-all hover:bg-white/10"
            >
              Pelajari Lebih Lanjut
            </a>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce">
          <svg className="h-8 w-8 text-white drop-shadow-md" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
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
      <footer className="bg-slate-950 py-12 text-center text-slate-400">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <p className="text-base text-slate-500">
            &copy; {new Date().getFullYear()} MINDASIH. Powered by {schoolName}
          </p>
        </div>
      </footer>

    </main>
  );
}
