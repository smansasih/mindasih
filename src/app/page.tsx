export default function Home() {
  return (
    <main className="min-h-screen bg-[#F7F8FC] text-slate-900">
      {/* Navbar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-xl text-white">
              🧠
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-indigo-600">
                MINDASIH
              </h1>
              <p className="text-xs text-slate-500">
                Mindset Development & Growth
              </p>
            </div>
          </div>

          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#fitur" className="hover:text-indigo-600">
              Fitur
            </a>

            <a href="#tentang" className="hover:text-indigo-600">
              Tentang
            </a>

            <button className="rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white transition hover:bg-indigo-700">
              Login
            </button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 lg:grid-cols-2 lg:py-28">
          
          {/* Left */}
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-600">
              🧠 Pemetaan Mindset
            </div>

            <h2 className="max-w-3xl text-5xl font-extrabold leading-tight tracking-tight md:text-6xl">
              Memetakan
              <span className="block text-indigo-600">
                Pola Pikir
              </span>
              Guru & Tenaga Kependidikan
            </h2>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              MINDASIH membantu sekolah memahami profil pola pikir,
              melakukan refleksi, merancang pengembangan diri, dan
              melakukan coaching secara terarah dan berkelanjutan.
            </p>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <button className="rounded-xl bg-indigo-600 px-7 py-3.5 font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700">
                🚀 Mulai Sekarang
              </button>

              <button className="rounded-xl border border-indigo-200 bg-white px-7 py-3.5 font-semibold text-indigo-600 transition hover:bg-indigo-50">
                ℹ Pelajari MINDASIH
              </button>
            </div>

            <div className="mt-8 flex flex-wrap gap-6 text-sm text-slate-500">
              <span>✓ Data aman</span>
              <span>✓ Terstruktur</span>
              <span>✓ Berbasis pengembangan</span>
            </div>
          </div>

          {/* Right */}
          <div className="relative">
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-indigo-100 blur-2xl" />

            <div className="relative rounded-3xl border border-indigo-100 bg-white p-8 shadow-2xl shadow-indigo-100">
              <div className="flex min-h-[380px] flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50">
                
                <div className="flex h-32 w-32 items-center justify-center rounded-full bg-white text-6xl shadow-lg">
                  🧠
                </div>

                <h3 className="mt-8 text-2xl font-bold text-slate-800">
                  MINDASIH
                </h3>

                <p className="mt-2 text-center text-slate-500">
                  Mindset Development
                  <br />
                  & Growth Platform
                </p>

                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-indigo-600 shadow-sm">
                    Assessment
                  </span>

                  <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-purple-600 shadow-sm">
                    Reflection
                  </span>

                  <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-emerald-600 shadow-sm">
                    Coaching
                  </span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Feature */}
      <section id="fitur" className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-semibold text-indigo-600">
              EKOSISTEM MINDASIH
            </p>

            <h2 className="mt-2 text-3xl font-bold tracking-tight">
              Bukan sekadar assessment
            </h2>

            <p className="mt-4 text-slate-600">
              Hasil pemetaan menjadi dasar untuk refleksi,
              coaching, dan pengembangan profesional berkelanjutan.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            
            <div className="rounded-2xl border border-slate-200 p-6 transition hover:-translate-y-1 hover:shadow-lg">
              <div className="text-3xl">📊</div>

              <h3 className="mt-4 text-xl font-bold">
                Assessment
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                Memetakan kecenderungan pola pikir guru dan tenaga
                kependidikan berdasarkan instrumen yang telah disiapkan.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-6 transition hover:-translate-y-1 hover:shadow-lg">
              <div className="text-3xl">💭</div>

              <h3 className="mt-4 text-xl font-bold">
                Reflection
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                Membantu pengguna memahami hasil pemetaan dan
                mengidentifikasi area pengembangan diri.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-6 transition hover:-translate-y-1 hover:shadow-lg">
              <div className="text-3xl">🤝</div>

              <h3 className="mt-4 text-xl font-bold">
                Coaching
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                Kepala sekolah dapat melakukan coaching dan
                memantau tindak lanjut pengembangan secara sistematis.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-bold">MINDASIH</p>
            <p className="text-sm text-slate-400">
              Mindset Development & Growth Platform
            </p>
          </div>

          <p className="text-sm text-slate-400">
            SMA Negeri 1 Sumberasih
          </p>
        </div>
      </footer>
    </main>
  );
}