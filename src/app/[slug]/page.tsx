import { notFound } from "next/navigation";
import Link from "next/link";
import { getSchoolBySlug } from "@/services/schools/schoolBranding";
import AutoTourScroll from "@/components/AutoTourScroll";
import type { Metadata } from "next";

export const revalidate = 60;

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const school = await getSchoolBySlug(slug);

  if (!school) {
    return {
      title: "MINDASIH - Platform Pemetaan Mindset",
    };
  }

  return {
    title: `MINDASIH | ${school.name}`,
    description: `Platform Pemetaan Mindset dan Pengembangan Kompetensi Terukur untuk ${school.name}.`,
  };
}

export default async function SchoolLandingPage({ params }: Props) {
  const { slug } = await params;
  const school = await getSchoolBySlug(slug);

  if (!school) {
    notFound();
  }

  const themeColor = school.theme_color || "#012f5b";
  const heroBg = school.hero_bg_url || "https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=2070&auto=format&fit=crop";

  return (
    <main className="min-h-screen bg-slate-50 font-sans selection:bg-indigo-500/30">
      <AutoTourScroll />

      {/* Hero Section */}
      <section
        className="relative flex min-h-[90vh] flex-col items-center justify-center bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url('${heroBg}')` }}
      >
        {/* Solid dark overlay for extremely high text contrast */}
        <div className="absolute inset-0 bg-slate-950/80" />

        {/* Navigation / Header overlay */}
        <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 py-4 sm:px-8 sm:py-6 lg:px-16">
          <div className="flex items-center gap-3 sm:gap-4">
            {school.logo_url && (
              <img
                src={school.logo_url}
                alt={school.name}
                decoding="async"
                className="h-14 sm:h-18 w-auto object-contain drop-shadow-md"
              />
            )}
            <div className="flex flex-col">
              <span className="text-sm font-extrabold uppercase tracking-wider text-white sm:text-base lg:tracking-widest drop-shadow">
                {school.name}
              </span>
              {school.npsn && (
                <span className="text-[11px] font-semibold text-slate-300">
                  NPSN: {school.npsn} {school.regency ? `• ${school.regency}` : ""}
                </span>
              )}
            </div>
          </div>

          <Link
            href={`/${slug}/login`}
            className="hidden sm:inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-lg transition-all hover:scale-105"
            style={{ backgroundColor: themeColor }}
          >
            <span>Masuk Portal</span>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        </div>

        {/* Center Hero Content */}
        <div className="relative z-10 flex flex-col items-center px-4 text-center animate-in fade-in slide-in-from-bottom-8 duration-1000 max-w-4xl mx-auto mt-14 sm:mt-10">
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold text-white mb-6 border border-white/20 backdrop-blur-md shadow-md"
            style={{ backgroundColor: `${themeColor}99` }}
          >
            <span>🏫 Portal Resmi {school.code}</span>
            <span>•</span>
            <span>Tahun Ajaran {school.academic_year}</span>
          </div>

          <h1 className="text-4xl font-black tracking-tight text-white sm:text-6xl lg:text-7xl drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)]">
            MINDASIH
          </h1>

          <div className="mt-4 flex w-full max-w-full flex-wrap justify-center gap-x-2 gap-y-1.5 text-[10px] font-bold tracking-wide text-white sm:gap-x-4 sm:gap-y-2 sm:text-xs md:text-sm drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
            <span className="whitespace-nowrap">🧠 Mindset</span>
            <span className="whitespace-nowrap">✨ Innovation</span>
            <span className="whitespace-nowrap">🌱 Nurturing</span>
            <span className="whitespace-nowrap">🚀 Development</span>
            <span className="whitespace-nowrap">🏅 Achievement</span>
            <span className="whitespace-nowrap">🤝 Synergy</span>
            <span className="whitespace-nowrap">🛡️ Integrity</span>
            <span className="whitespace-nowrap">🌿 Harmony</span>
          </div>

          <p className="mt-6 max-w-3xl text-base font-medium leading-relaxed text-slate-100 sm:text-lg lg:text-xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] mx-auto">
            Platform digital terintegrasi untuk pemetaan pola pikir, supervisi, dan pengembangan kompetensi warga sekolah{" "}
            <strong className="text-white font-bold underline decoration-white/30">{school.name}</strong> secara terukur dan berkelanjutan.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <Link
              href={`/${slug}/login`}
              className="rounded-full px-8 py-4 text-base sm:text-lg font-bold text-white shadow-xl transition-all hover:-translate-y-1 text-center"
              style={{ backgroundColor: themeColor }}
            >
              Masuk Portal {school.code || "Sekolah"}
            </Link>
            <a
              href="#fitur"
              className="rounded-full px-8 py-4 text-base sm:text-lg font-bold text-white ring-2 ring-white/50 transition-all hover:bg-white/10 text-center"
            >
              Tentang Program
            </a>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 animate-bounce">
          <svg className="h-6 w-6 text-white drop-shadow-md" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </div>
      </section>

      {/* Features Section */}
      <section id="fitur" className="bg-white py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-base font-bold uppercase tracking-wider" style={{ color: themeColor }}>
              Sinergi & Transformasi Pendidikan
            </h2>
            <p className="mt-2 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
              Fokus Pengembangan di {school.name}
            </p>
            <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
              MINDASIH menyediakan instrumen terstandardisasi untuk menggali potensi, menguatkan Growth Mindset, serta memfasilitasi pembinaan coaching & mentoring yang presisi.
            </p>
          </div>

          <div className="mx-auto mt-14 grid max-w-2xl grid-cols-1 gap-8 sm:mt-16 lg:max-w-none lg:grid-cols-3">
            <div className="rounded-3xl border border-slate-200 bg-slate-50/50 p-8 shadow-sm transition hover:shadow-md">
              <div className="text-3xl mb-4">🎯</div>
              <h3 className="text-lg font-bold text-slate-900">Pemetaan Pola Pikir Mendalam</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Mengukur orientasi Growth Mindset vs Fixed Mindset secara komprehensif melalui instrumen diagnostik terstandardisasi.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50/50 p-8 shadow-sm transition hover:shadow-md">
              <div className="text-3xl mb-4">🤝</div>
              <h3 className="text-lg font-bold text-slate-900">Coaching & Mentoring</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Membantu pimpinan sekolah dan guru dalam merancang tindak lanjut dan rencana aksi nyata berdasar data faktual.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50/50 p-8 shadow-sm transition hover:shadow-md">
              <div className="text-3xl mb-4">📊</div>
              <h3 className="text-lg font-bold text-slate-900">Laporan & Rapor Terintegrasi</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Dokumentasi resmi hasil pemetaan yang dilengkapi dengan tanda tangan digital kepala sekolah untuk akuntabilitas.
              </p>
            </div>
          </div>

          {/* School Information Banner */}
          <div className="mt-16 rounded-3xl bg-slate-900 text-white p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="text-xl sm:text-2xl font-bold">{school.name}</h3>
              <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-xl">
                {school.address ? `${school.address}, ` : ""}
                {school.district ? `Kec. ${school.district}, ` : ""}
                {school.regency ? `${school.regency}, ` : ""}
                {school.province || "Jawa Timur"}
              </p>
              {school.headmaster_name && (
                <p className="text-xs text-indigo-300 font-medium mt-2">
                  Kepala Sekolah: <strong>{school.headmaster_name}</strong>
                  {school.headmaster_nip ? ` (NIP. ${school.headmaster_nip})` : ""}
                </p>
              )}
            </div>

            <Link
              href={`/${slug}/login`}
              className="shrink-0 rounded-2xl px-6 py-3.5 text-sm font-bold text-white shadow-lg transition hover:opacity-90"
              style={{ backgroundColor: themeColor }}
            >
              Masuk Portal {school.code}
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 py-8 text-center text-xs text-slate-500 border-t border-slate-800">
        <p>© {new Date().getFullYear()} MINDASIH • {school.name}. Hak Cipta Dilindungi.</p>
      </footer>
    </main>
  );
}
