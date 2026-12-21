import { notFound } from "next/navigation";
import { getSchoolBySlug } from "@/services/schools/schoolBranding";
import LoginForm from "@/app/login/LoginForm";
import Link from "next/link";
import type { Metadata } from "next";

export const revalidate = 60;

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const school = await getSchoolBySlug(slug);

  if (!school) {
    return { title: "Login | MINDASIH" };
  }

  return {
    title: `Login Portal | ${school.name}`,
    description: `Login ke sistem MINDASIH ${school.name}`,
  };
}

export default async function SchoolLoginPage({ params }: Props) {
  const { slug } = await params;
  const school = await getSchoolBySlug(slug);

  if (!school) {
    notFound();
  }

  const themeColor = school.theme_color || "#012f5b";
  const loginBg = school.login_bg_url;

  return (
    <main
      className="relative flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 px-6 overflow-hidden transition-colors duration-500 bg-cover bg-center"
      style={{
        backgroundImage: loginBg ? `url('${loginBg}')` : undefined,
        "--theme-color": themeColor,
      } as React.CSSProperties}
    >
      {/* Dark overlay if custom background image exists */}
      {loginBg && <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm" />}

      {/* Background Gradient Orbs */}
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
          {school.logo_url && (
            <img
              src={school.logo_url}
              alt={school.name}
              decoding="async"
              className="mb-2 h-20 sm:h-24 w-auto object-contain drop-shadow-xl"
            />
          )}

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white drop-shadow-sm leading-none">
            MINDASIH
          </h1>

          <p className="mt-1.5 text-xs sm:text-sm font-bold uppercase tracking-widest text-slate-700 dark:text-slate-200">
            {school.name}
          </p>

          {school.npsn && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              NPSN: {school.npsn}
            </span>
          )}
        </div>

        {/* Card Login */}
        <div className="overflow-hidden rounded-3xl p-8 border border-slate-200 dark:border-white/10 shadow-2xl transition-colors duration-500 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Selamat Datang
            </h2>
            <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400">
              Masuk dengan akun Guru, Tendik, atau Siswa
            </p>
          </div>

          <LoginForm themeColor={themeColor} />

          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 text-center">
            <Link
              href={`/${slug}`}
              className="text-xs font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition"
            >
              ← Kembali ke Halaman Utama {school.code}
            </Link>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
          MINDASIH · {school.name}
        </p>
      </div>
    </main>
  );
}
