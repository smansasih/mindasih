"use client";

import { useEffect } from "react";
import { useProfile } from "@/providers/ProfileProvider";
import { useRouter } from "next/navigation";
import { setDocumentPrintTitle } from "@/lib/print-helpers";
import Link from "next/link";

export default function AdminProductBookPage() {
  const router = useRouter();
  const { profile, isAdmin, isSuperAdmin, loading: profileLoading } = useProfile();

  useEffect(() => {
    if (!profileLoading && !isAdmin && !isSuperAdmin) {
      router.replace("/dashboard");
    }
  }, [profileLoading, isAdmin, isSuperAdmin, router]);

  const handlePrint = () => {
    setDocumentPrintTitle("buku_produk_mindasih", profile?.full_name || "admin");
    window.print();
  };

  if (profileLoading || (!isAdmin && !isSuperAdmin)) return null;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 print:pb-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Sticky Header Control (Hidden in Print) */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 p-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 print:hidden">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 mb-0.5">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            <span>Akses Khusus Administrator</span>
          </div>
          <h1 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            📖 Buku Produk & Dokumen Spesifikasi MINDASIH
          </h1>
          <p className="text-xs text-slate-500">
            Dokumen manual produk resmi, panduan visual, modul supervisi, dan metodologi pemetaan.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/admin/config"
            className="px-4 py-2 text-sm font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            Ke Pengaturan
          </Link>
          <button
            onClick={handlePrint}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-md transition flex items-center gap-2 cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            <span>Cetak / Unduh PDF</span>
          </button>
        </div>
      </div>

      {/* PRINTABLE DOKUMEN BUKU PRODUK */}
      <div className="bg-white text-slate-900 p-8 sm:p-12 print:p-0 rounded-2xl shadow-xl print:shadow-none border border-slate-300 dark:border-slate-700 print:border-none space-y-8 print:space-y-6" id="printable-area">

        {/* COVER BUKU PRODUK */}
        <div className="bg-slate-50 border border-slate-300 rounded-2xl p-8 text-center space-y-4 print:bg-white print:border-black">
          <div className="inline-block px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full font-bold text-xs uppercase tracking-widest print:bg-slate-200 print:text-black">
            Buku Panduan & Dokumentasi Spesifikasi Produk Resmi
          </div>
          <h2 className="text-3xl print:text-2xl font-black text-slate-900 uppercase tracking-tight">
            MINDASIH: Sistem Pemetaan Pola Pikir & Supervisi Pembelajaran Mendalam
          </h2>
          <p className="text-sm text-slate-600 print:text-black max-w-3xl mx-auto leading-relaxed">
            Platform Diagnostik Pola Pikir, Coaching-Mentoring, serta Supervisi & Observasi Pembelajaran Mendalam (Deep Learning) Berbasis 8 Dimensi Profil Lulusan & Teori Growth Mindset Dr. Carol Dweck untuk Super Admin, Kepala Sekolah, Guru, Tendik, dan Siswa.
          </p>
          <div className="pt-4 border-t border-slate-200 print:border-black grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-semibold">
            <div>
              <span className="block text-slate-500">Versi Sistem</span>
              <span className="font-bold text-slate-900">2.2.0 (Edisi Pembelajaran Mendalam)</span>
            </div>
            <div>
              <span className="block text-slate-500">Institusi</span>
              <span className="font-bold text-slate-900">SMAN 1 Sumberasih</span>
            </div>
            <div>
              <span className="block text-slate-500">Hak Akses</span>
              <span className="font-bold text-indigo-700">Manajemen & Administrator</span>
            </div>
            <div>
              <span className="block text-slate-500">Pembaruan Terakhir</span>
              <span className="font-bold text-slate-900">Agustus 2026</span>
            </div>
          </div>
        </div>

        {/* BAB 1: PENDAHULUAN & VISI PRODUK */}
        <section className="space-y-4">
          <h3 className="text-xl font-bold border-b-2 border-black pb-1.5 uppercase tracking-wide flex items-center gap-2">
            <span>BAB 1: PENDAHULUAN & VISI PRODUK</span>
          </h3>
          <div className="space-y-3 text-sm leading-relaxed text-slate-800 text-justify">
            <h4 className="font-bold text-base text-slate-900">1.1 Visi Utama Produk</h4>
            <p>
              <strong>MINDASIH</strong> (<em>Mindset Assessment & Diagnostic System for Innovative School Growth</em>) dirancang sebagai ekosistem digital komprehensif di SMAN 1 Sumberasih untuk memadukan pemetaan Pola Pikir (<em>Growth Mindset vs Fixed Mindset</em>), pembimbingan berkelanjutan (*Coaching & Mentoring*), serta penjaminan mutu pedagogik melalui **Supervisi Perencanaan dan Observasi Kelas Pembelajaran Mendalam (Deep Learning)**.
            </p>
            
            <h4 className="font-bold text-base text-slate-900 mt-4">1.2 Tujuan Strategis</h4>
            <ol className="list-decimal list-inside space-y-1.5 pl-2">
              <li><strong>Diagnostik Terintegrasi</strong>: Mengukur kecenderungan pola pikir warga sekolah melalui instrumen bertahap yang tervalidasi secara saintifik.</li>
              <li><strong>Transformasi Pola Pikir</strong>: Mengubah pola pikir terpaku (<em>Fixed Mindset</em>) menjadi bertumbuh (<em>Growth Mindset</em>) melalui siklus Refleksi Diri dan Aksi Nyata Pengembangan Diri.</li>
              <li><strong>Supervisi Pedagogik & Observasi Kelas Mendalam</strong>: Menelaah kesiapan perencanaan pembelajaran (RPP/Modul Ajar) dan mengamati pelaksanaan pembelajaran konkret di kelas berdasarkan 3 Prinsip (Berkesadaran, Bermakna, Menggembirakan) serta 3 Tahap Pengalaman Belajar (Memahami, Mengaplikasi, Merefleksi).</li>
              <li><strong>Kepemimpinan Berbasis Data (Data-Driven Leadership)</strong>: Memberdayakan Kepala Sekolah dalam mengambil keputusan pembinaan, coaching, dan pelaporan akreditasi secara otomatis.</li>
            </ol>
          </div>
        </section>

        {/* BAB 2: KERANGKA KERJA TEORETIS */}
        <section className="space-y-4">
          <h3 className="text-xl font-bold border-b-2 border-black pb-1.5 uppercase tracking-wide">
            BAB 2: KERANGKA KERJA TEORETIS & 8 DIMENSI PROFIL LULUSAN
          </h3>
          <div className="space-y-3 text-sm leading-relaxed text-slate-800 text-justify">
            <h4 className="font-bold text-base text-slate-900">2.1 Teori Growth Mindset (Dr. Carol S. Dweck, Stanford University)</h4>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li><strong>Growth Mindset (Pola Pikir Bertumbuh)</strong>: Keyakinan dasar bahwa kompetensi, kecerdasan, dan keterampilan pedagogik dapat terus diasah melalui dedikasi, usaha terarah, dan umpan balik reflektif.</li>
              <li><strong>Fixed Mindset (Pola Pikir Terpaku)</strong>: Keyakinan bahwa bakat dan kemampuan adalah sesuatu yang mutlak/statis sehingga rentan menghindari tantangan baru.</li>
            </ul>

            <h4 className="font-bold text-base text-slate-900 mt-4">2.2 8 Dimensi Profil Lulusan Pembelajaran Mendalam</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong className="text-slate-900 block text-sm">1. Spiritual</strong>
                Keimanan, ketakwaan, integritas moral, dan keteladanan etika dalam kehidupan sehari-hari.
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong className="text-slate-900 block text-sm">2. Kebangsaan</strong>
                Kesadaran berbangsa, rasa cinta tanah air, dan tanggung jawab sosial kemasyarakatan.
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong className="text-slate-900 block text-sm">3. Kritis</strong>
                Penalaran objektif, kemampuan analisis mendalam, pemikiran logis, dan pemecahan masalah kompleks.
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong className="text-slate-900 block text-sm">4. Kreatif</strong>
                Kemampuan menghasilkan gagasan orisinal, diferensiasi pembelajaran, dan adaptasi inovasi.
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong className="text-slate-900 block text-sm">5. Kolaboratif</strong>
                Kerja sama tim, sinergi Komunitas Belajar (Kombel), dan empati antar warga sekolah.
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong className="text-slate-900 block text-sm">6. Komunikatif</strong>
                Efektivitas menyampaikan gagasan secara lisan/tulisan serta kemampuan menyimak aktif.
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong className="text-slate-900 block text-sm">7. Mandiri</strong>
                Regulasi emosi, otonomi belajar/bekerja, dan resiliensi menghadapi tantangan pendidikan.
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong className="text-slate-900 block text-sm">8. Sehat</strong>
                Keseimbangan kebugaran fisik, kesehatan mental, dan kesejahteraan emosional (well-being).
              </div>
            </div>

            <h4 className="font-bold text-base text-slate-900 mt-5">2.3 Instrumen Pola Pikir & Budaya Bertumbuh Warga Sekolah (Universal 10 Butir Aspek)</h4>
            <p>
              Dirancang khusus sebagai instrumen universal, inklusif, dan bermakna untuk seluruh warga sekolah (Guru, Tenaga Kependidikan, dan Siswa) guna memetakan iklim budaya belajar, gotong royong, resiliensi, dan keterbukaan terhadap inovasi.
            </p>

            <div className="space-y-2 mt-2">
              <strong className="text-xs uppercase font-bold text-slate-900 block">3 Dimensi Inti & Rumus Penilaian:</strong>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg">
                  <strong className="text-emerald-900 block">1. Sikap & Resiliensi Mandiri</strong>
                  <span className="text-[10px] text-slate-600 block mb-1">Butir Soal: 1, 2, 3, 7, 10 (Maks 20 Poin)</span>
                  Keyakinan potensi bertumbuh, ketekunan proses, dan kedewasaan reflektif.
                </div>
                <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg">
                  <strong className="text-blue-900 block">2. Keterbukaan & Eksplorasi</strong>
                  <span className="text-[10px] text-slate-600 block mb-1">Butir Soal: 4, 5, 8 (Maks 12 Poin)</span>
                  Penerimaan kritik/masukan, inspirasi prestasi rekan, dan rasa ingin tahu.
                </div>
                <div className="p-2.5 bg-purple-50 border border-purple-200 rounded-lg">
                  <strong className="text-purple-900 block">3. Iklim Sosial & Kolaborasi</strong>
                  <span className="text-[10px] text-slate-600 block mb-1">Butir Soal: 6, 9 (Maks 8 Poin)</span>
                  Budaya gotong royong, saling menghargai, dan iklim sekolah ramah.
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-100 border border-slate-300 rounded-lg text-xs space-y-1.5 mt-2">
              <strong className="text-slate-900 block">Rumus Analisis & Kategori Capaian:</strong>
              <div className="font-mono text-[11px] bg-white p-2 border border-slate-300 rounded">
                Indeks (%) = (Total Skor Perolehan / 40) × 100%
              </div>
              <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-700">
                <li><strong>≥ 85% (Skor 34-40)</strong>: Budaya Bertumbuh Sangat Kuat (<em>Strong Growth Mindset</em>)</li>
                <li><strong>70% - 84% (Skor 28-33)</strong>: Budaya Bertumbuh Berkembang (<em>Developing Growth Mindset</em>)</li>
                <li><strong>55% - 69% (Skor 22-27)</strong>: Pola Pikir Campuran / Transisi (<em>Mixed Mindset</em>)</li>
                <li><strong>&lt; 55% (Skor 10-21)</strong>: Pola Pikir Tetap / Perlu Penguatan (<em>Fixed Mindset Tendency</em>)</li>
              </ul>
            </div>
          </div>
        </section>

        {/* BAB 3: SCREENSHOT & DOKUMENTASI VISUAL ANTARMUKA (UI OVERVIEW) */}
        <section className="space-y-6">
          <h3 className="text-xl font-bold border-b-2 border-black pb-1.5 uppercase tracking-wide">
            BAB 3: PANDUAN VISUAL & SCREENSHOT ANTARMUKA APLIKASI
          </h3>

          {/* 3.1 SCREENSHOT GET STARTED & LOGIN */}
          <div className="space-y-4">
            <h4 className="font-bold text-base text-slate-900">3.1 Halaman Beranda (Get Started) & Halaman Login</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Mockup Landing Page */}
              <div className="border border-slate-300 rounded-xl overflow-hidden shadow-sm bg-slate-900 text-white p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-[11px] text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  </div>
                  <span className="font-mono">mindasih.sch.id (Get Started)</span>
                </div>
                <div className="p-4 bg-gradient-to-br from-indigo-900/60 to-purple-900/60 rounded-lg text-center space-y-2 border border-indigo-500/30">
                  <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 text-[10px] rounded-full font-bold">SMAN 1 SUMBERASIH</span>
                  <h5 className="font-black text-sm text-white">Sistem Pemetaan Pola Pikir & Pembelajaran Mendalam</h5>
                  <p className="text-[10px] text-slate-300">Ekosistem diagnostik Growth Mindset 8 Dimensi Profil Lulusan & Supervisi Kelas.</p>
                  <div className="pt-2 flex justify-center gap-2">
                    <span className="px-3 py-1 bg-indigo-600 text-white font-bold text-[10px] rounded-md shadow">Mulai Sekarang</span>
                    <span className="px-3 py-1 bg-slate-800 text-slate-300 font-bold text-[10px] rounded-md border border-slate-700">Panduan</span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 text-center italic">Gambar 3.1.a: Tampilan Landing Page / Get Started</p>
              </div>

              {/* Mockup Login Page */}
              <div className="border border-slate-300 rounded-xl overflow-hidden shadow-sm bg-slate-900 text-white p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-[11px] text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  </div>
                  <span className="font-mono">/login (Halaman Masuk)</span>
                </div>
                <div className="p-4 bg-slate-800/80 rounded-lg space-y-2.5 border border-slate-700">
                  <div className="text-center">
                    <span className="font-bold text-xs text-white">Masuk ke MINDASIH</span>
                    <p className="text-[9px] text-slate-400">Gunakan NIP / NISN / Email terdaftar</p>
                  </div>
                  <div className="space-y-1.5 text-[10px]">
                    <div className="p-1.5 bg-slate-900 rounded border border-slate-700 text-slate-400 font-mono">197702142010011013</div>
                    <div className="p-1.5 bg-slate-900 rounded border border-slate-700 text-slate-400 font-mono">••••••••••••</div>
                    <div className="p-1.5 bg-indigo-600 text-white font-bold text-center rounded shadow cursor-pointer">Masuk Sekarang</div>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 text-center italic">Gambar 3.1.b: Tampilan Autentikasi Pengguna</p>
              </div>

            </div>
          </div>

          {/* 3.2 SCREENSHOT ANTARMUKA ADMIN */}
          <div className="space-y-3">
            <h4 className="font-bold text-base text-slate-900">3.2 Antarmuka Pengelolaan Super Admin</h4>
            <div className="border border-slate-300 rounded-xl p-4 bg-slate-50 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                
                <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm space-y-1.5">
                  <div className="font-bold text-indigo-700 flex items-center gap-1">
                    <span>👥 Manajemen Pengguna</span>
                  </div>
                  <p className="text-[10px] text-slate-600 leading-tight">Kelola ribuan data pengguna (Guru, Tendik, Siswa, Kepala Sekolah), import Excel massal, edit profil, dan tombol reset password instan.</p>
                  <div className="p-1.5 bg-indigo-50 text-indigo-900 rounded text-[9px] font-mono">/dashboard/admin/users</div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm space-y-1.5">
                  <div className="font-bold text-emerald-700 flex items-center gap-1">
                    <span>📑 Manajemen Instrumen</span>
                  </div>
                  <p className="text-[10px] text-slate-600 leading-tight">Konfigurasi bank instrumen 3 tahap, target responden (Guru/Tendik/Siswa), bobot skor biner/likert, dan status publikasi instrumen.</p>
                  <div className="p-1.5 bg-emerald-50 text-emerald-900 rounded text-[9px] font-mono">/dashboard/admin/instruments</div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm space-y-1.5">
                  <div className="font-bold text-purple-700 flex items-center gap-1">
                    <span>⚙️ Pengaturan & TTD Digital</span>
                  </div>
                  <p className="text-[10px] text-slate-600 leading-tight">Kelola KOP Logo Sekolah, tahun ajaran aktif, semester, dan unggah Tanda Tangan Digital resmi Kepala Sekolah.</p>
                  <div className="p-1.5 bg-purple-50 text-purple-900 rounded text-[9px] font-mono">/dashboard/admin/config</div>
                </div>

              </div>
              <p className="text-[10px] text-slate-500 text-center italic">Gambar 3.2: Tiga Pilar Modul Utama Administrator MINDASIH</p>
            </div>
          </div>

          {/* 3.3 SCREENSHOT ANTARMUKA KEPALA SEKOLAH */}
          <div className="space-y-3">
            <h4 className="font-bold text-base text-slate-900">3.3 Antarmuka Kepemimpinan Kepala Sekolah (Coaching, Mentoring & Supervisi)</h4>
            <div className="border border-slate-300 rounded-xl p-4 bg-slate-50 space-y-3">
              
              {/* Dashboard Preview */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <span className="font-black text-xs text-slate-800">Pusat Kendali Supervisi & Analisa Pola Pikir Sekolah</span>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">Indeks Sekolah: 84.6% (Growth Mindset)</span>
                </div>

                {/* 4 Cards Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                  <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-lg">
                    <span className="text-[10px] text-emerald-700 font-bold block">Growth Mindset</span>
                    <span className="text-base font-black text-emerald-900">42 Staf</span>
                  </div>
                  <div className="p-2 bg-indigo-50 border border-indigo-200 rounded-lg">
                    <span className="text-[10px] text-indigo-700 font-bold block">Growth Fixed</span>
                    <span className="text-base font-black text-indigo-900">18 Staf</span>
                  </div>
                  <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg">
                    <span className="text-[10px] text-amber-700 font-bold block">Fixed Growth</span>
                    <span className="text-base font-black text-amber-900">6 Staf</span>
                  </div>
                  <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg">
                    <span className="text-[10px] text-rose-700 font-bold block">Fixed Mindset</span>
                    <span className="text-base font-black text-rose-900">1 Staf</span>
                  </div>
                </div>

                {/* Supervisi & Observasi Action Box */}
                <div className="p-3 bg-slate-900 text-white rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div>
                    <span className="font-bold text-xs block text-white">🔭 Modul Supervisi & Observasi Kelas</span>
                    <span className="text-[10px] text-slate-300">Telaah RPP terintegrasi PPB & Observasi Pengajaran Nyata (Prinsip & Pengalaman Belajar)</span>
                  </div>
                  <div className="flex gap-1.5 text-[9px] font-bold">
                    <span className="px-2 py-1 bg-amber-500 text-white rounded">Revisi</span>
                    <span className="px-2 py-1 bg-emerald-500 text-white rounded">Diterima</span>
                    <span className="px-2 py-1 bg-indigo-500 text-white rounded">Observasi Kelas</span>
                  </div>
                </div>
              </div>

              <p className="text-[10px] text-slate-500 text-center italic">Gambar 3.3: Pusat Kendali Supervisi & Analisa Pola Pikir Kepala Sekolah</p>
            </div>
          </div>

          {/* 3.4 SCREENSHOT ANTARMUKA GURU */}
          <div className="space-y-3">
            <h4 className="font-bold text-base text-slate-900">3.4 Antarmuka Guru: Diagnostik, RPP-PM, dan Hasil Analisis</h4>
            <div className="border border-slate-300 rounded-xl p-4 bg-slate-50 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                
                {/* Instrumen Pola Pikir */}
                <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm space-y-2">
                  <div className="font-bold text-slate-900 flex items-center gap-1">
                    <span>✏️ 1. Instrumen Pola Pikir</span>
                  </div>
                  <p className="text-[10px] text-slate-600">Pengisian bertahap (Tahap 1 Biner, Tahap 2 Likert, Tahap 3 Validasi Konsistensi Skenario Nyata).</p>
                  <div className="p-1 bg-slate-100 text-[9px] text-emerald-700 font-bold rounded text-center">Status: Selesai 100%</div>
                </div>

                {/* Instrumen RPP-PM */}
                <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm space-y-2">
                  <div className="font-bold text-slate-900 flex items-center gap-1">
                    <span>📄 2. Instrumen RPP-PM (PPB)</span>
                  </div>
                  <p className="text-[10px] text-slate-600">Unggah file PDF RPP/Modul Ajar dan input 10 butir aspek telaah beserta kutipan kalimat bukti.</p>
                  <div className="p-1 bg-indigo-50 text-[9px] text-indigo-700 font-bold rounded text-center">Status: Diterima & Selesai</div>
                </div>

                {/* Hasil Analisis Pola Pikir */}
                <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm space-y-2">
                  <div className="font-bold text-slate-900 flex items-center gap-1">
                    <span>📊 3. Hasil & Refleksi Pola Pikir</span>
                  </div>
                  <p className="text-[10px] text-slate-600">Visualisasi profil pola pikir, pemantik kesadaran diri, modal keunggulan utama, dan area fokus bertumbuh.</p>
                  <div className="p-1 bg-purple-50 text-[9px] text-purple-700 font-bold rounded text-center">Analisis & Rekomendasi</div>
                </div>

              </div>
              <p className="text-[10px] text-slate-500 text-center italic">Gambar 3.4: Tiga Alur Kerja Utama Guru di MINDASIH</p>
            </div>
          </div>

          {/* 3.5 SCREENSHOT ANTARMUKA TENDIK & SISWA */}
          <div className="space-y-3">
            <h4 className="font-bold text-base text-slate-900">3.5 Antarmuka Tenaga Kependidikan (Tendik) & Siswa</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              <div className="border border-slate-300 rounded-xl p-4 bg-white space-y-2">
                <div className="font-bold text-xs text-amber-800 flex items-center gap-1">
                  <span>🏢 Ruang Staf Tenaga Kependidikan (Tendik)</span>
                </div>
                <p className="text-[10px] text-slate-600 leading-relaxed">
                  Dikhususkan untuk staf tata usaha, laboratorium, perpustakaan, dan staf operasional. Berfokus pada <em>Instrumen Pola Pikir</em> pelayanan, <em>Hasil Pola Pikir</em>, dan <em>Refleksi Layanan Publik</em>.
                </p>
              </div>

              <div className="border border-slate-300 rounded-xl p-4 bg-white space-y-2">
                <div className="font-bold text-xs text-purple-800 flex items-center gap-1">
                  <span>🎓 Ruang Peserta Didik (Siswa)</span>
                </div>
                <p className="text-[10px] text-slate-600 leading-relaxed">
                  Antarmuka ramah siswa untuk mengenali pola pikir diri, mengukur ketangguhan belajar (*Academic Resilience*), melihat kesimpulan pola pikir pribadi, dan menuliskan target belajar mandiri.
                </p>
              </div>

            </div>
          </div>

        </section>

        {/* BAB 4: RINCIAN FITUR LENGKAP 5 PERAN PENGGUNA */}
        <section className="space-y-6">
          <h3 className="text-xl font-bold border-b-2 border-black pb-1.5 uppercase tracking-wide">
            BAB 4: ARSITEKTUR MENU & RINCIAN FITUR PER PERAN
          </h3>

          {/* 4.1 SUPER ADMIN */}
          <div className="p-5 border border-indigo-200 bg-indigo-50/50 rounded-2xl space-y-3">
            <h4 className="font-black text-lg text-indigo-900 border-b border-indigo-200 pb-2">
              4.1 Peran Super Admin (Tata Kelola & Manajemen Sistem)
            </h4>
            <ul className="list-disc list-inside space-y-2 text-xs text-slate-800">
              <li><strong>Manajemen Pengguna (`/dashboard/admin/users`)</strong>: Mengelola akun seluruh pengguna (Guru, Tendik, Siswa, Kepala Sekolah), import massal, filter kelas/role, dan fitur reset password instan.</li>
              <li><strong>Manajemen Instrumen (`/dashboard/admin/instruments`)</strong>: Mengelola bank instrumen diagnostik, target responden, butir pertanyaan biner/likert, dan konfigurasi bobot instrumen.</li>
              <li><strong>Pengaturan Sistem (`/dashboard/admin/config`)</strong>: Mengatur profil sekolah, tahun pelajaran, semester aktif, upload logo sekolah/aplikasi, serta tanda tangan digital resmi Kepala Sekolah.</li>
              <li><strong>Buku Produk (`/dashboard/admin/product-book`)</strong>: Akses dokumentasi teknis dan manual spesifikasi produk lengkap dengan fitur cetak PDF standar A4.</li>
            </ul>
          </div>

          {/* 4.2 KEPALA SEKOLAH */}
          <div className="p-5 border border-emerald-200 bg-emerald-50/50 rounded-2xl space-y-3">
            <h4 className="font-black text-lg text-emerald-900 border-b border-emerald-200 pb-2">
              4.2 Peran Kepala Sekolah (Data-Driven Leadership, Coaching & Supervisi)
            </h4>
            <ul className="list-disc list-inside space-y-2 text-xs text-slate-800">
              <li><strong>Data Pengguna (`/dashboard/headmaster/users`)</strong>: Memantau direktori seluruh profil guru, staf, dan siswa terdaftar.</li>
              <li><strong>Progres Pemetaan (`/dashboard/headmaster/progress`)</strong>: Memantau laju penyelesaian pengisian instrumen pola pikir secara real-time.</li>
              <li><strong>Analisa Pola Pikir (`/dashboard/headmaster/analysis`)</strong>: Rekapitulasi 4 kuadran pola pikir (*Growth Mindset, Growth Fixed, Fixed Growth, Fixed Mindset*), Indeks Growth Mindset Sekolah, serta visualisasi distribusi dan komposisi pola pikir warga sekolah.</li>
              <li><strong>Coaching Pola Pikir (`/dashboard/headmaster/supervision`)</strong>: Membaca refleksi guru/tendik dan memberikan bimbingan coaching (*Catatan Pembinaan*) interaktif.</li>
              <li><strong>Mentoring Pola Pikir (`/dashboard/headmaster/follow-up`)</strong>: Memantau dan memberikan persetujuan serta masukan terhadap Rencana Aksi Nyata Pengembangan Diri guru dan tendik.</li>
              <li><strong>Supervisi & Observasi (`/dashboard/headmaster/lesson-plan-supervision`)</strong>:
                <ul className="list-circle list-inside pl-4 mt-1 space-y-1 text-slate-700">
                  <li><strong>Telaah Perencanaan (RPP)</strong>: Memeriksa dokumen PDF RPP guru, menilai 10 butir aspek terintegrasi PPB, memberikan Catatan Kritis dan Saran Perbaikan dengan alur 3 status (*Revisi, Diterima, Selesai*).</li>
                  <li><strong>Supervisi Lanjutan (Observasi Kelas)</strong>: Melakukan pengamatan langsung saat guru mengajar dengan 2 instrumen (*Prinsip Pembelajaran Mendalam* dan *Pengalaman Belajar Pembelajaran Mendalam*), mencatat Tindakan Guru, Perkataan Guru, serta Catatan Kesimpulan Supervisi.</li>
                </ul>
              </li>
              <li><strong>Cetak Laporan (`/dashboard/headmaster/reports`)</strong>: Mencetak 5 laporan rekapitulasi resmi format A4 dengan Kop Sekolah dan Tanda Tangan Digital otomatis.</li>
            </ul>
          </div>

          {/* 4.3 GURU */}
          <div className="p-5 border border-blue-200 bg-blue-50/50 rounded-2xl space-y-3">
            <h4 className="font-black text-lg text-blue-900 border-b border-blue-200 pb-2">
              4.3 Peran Guru (Refleksi Pedagogik, RPP-PM & Pembelajaran Mendalam)
            </h4>
            <ul className="list-disc list-inside space-y-2 text-xs text-slate-800">
              <li><strong>Instrumen Pola Pikir (`/dashboard/assessments`)</strong>: Mengisi instrumen diagnostik pola pikir bertahap.</li>
              <li><strong>Instrumen RPP-PM (PPB) (`/dashboard/lesson-plan-analysis`)</strong>:
                <ul className="list-circle list-inside pl-4 mt-1 space-y-1 text-slate-700">
                  <li>Mengunggah dokumen file RPP/Modul Ajar (PDF) dengan sistem penggantian file otomatis.</li>
                  <li>Mengisi 10 butir instrumen aspek telaah perencanaan beserta bukti teks kalimat nyata dari RPP.</li>
                  <li>Menerima instruksi revisi dari Kepala Sekolah dan melakukan perbaikan dokumen secara langsung.</li>
                  <li>Melihat dan mencetak 3 jenis dokumen instrumen resmi (*RPP, Prinsip PM, dan Pengalaman Belajar*).</li>
                </ul>
              </li>
              <li><strong>Hasil Pola Pikir (`/dashboard/results`)</strong>: Visualisasi profil kesimpulan pola pikir, modal kekuatan utama, dan area pengembangan prioritas bertumbuh.</li>
              <li><strong>Refleksi Diri (`/dashboard/reflection`)</strong>: Jurnal refleksi tantangan mengajar dan mengubah respon *Fixed Mindset* menjadi *Growth Mindset*.</li>
              <li><strong>Pengembangan Diri (`/dashboard/action-plan`)</strong>: Menyusun rencana aksi nyata peningkatan kompetensi guru.</li>
            </ul>
          </div>
        </section>

        {/* BAB 5: ALUR KERJA SUPERVISI PEMBELAJARAN MENDALAM */}
        <section className="space-y-4">
          <h3 className="text-xl font-bold border-b-2 border-black pb-1.5 uppercase tracking-wide">
            BAB 5: ALUR KERJA SUPERVISI & OBSERVASI PEMBELAJARAN MENDALAM (DEEP LEARNING)
          </h3>
          <div className="space-y-4 text-sm text-slate-800 leading-relaxed text-justify">
            <div className="p-4 bg-slate-50 border border-slate-300 rounded-xl space-y-2">
              <h4 className="font-bold text-slate-900">Siklus Supervisi 2 Tahap:</h4>
              <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-700">
                <li><strong>Tahap 1 (Supervisi RPP)</strong>: Guru mengisi 10 butir instrumen perencanaan dan mengunggah dokumen PDF. Kepala Sekolah memeriksa bukti kalimat, memberikan Catatan Kritis & Saran Perbaikan. Jika belum sesuai, Kepala Sekolah memilih <em>"Minta Revisi"</em>. Jika telah memenuhi syarat, Kepala Sekolah memilih <em>"Diterima & Selesai"</em>.</li>
                <li><strong>Tahap 2 (Supervisi Lanjutan / Observasi Kelas)</strong>: Setelah RPP berstatus <em>Diterima & Selesai</em>, tombol <strong>"🔭 Supervisi Lanjutan"</strong> aktif. Kepala Sekolah melakukan pengamatan di kelas dengan mengisi:
                  <ul className="list-circle list-inside pl-4 mt-1 space-y-0.5">
                    <li><strong>Instrumen Prinsip PM</strong>: 3 Prinsip (Berkesadaran 5 butir, Bermakna 5 butir, Menggembirakan 5 butir).</li>
                    <li><strong>Instrumen Pengalaman Belajar PM</strong>: 3 Tahap (Memahami 4 butir, Mengaplikasi 4 butir, Merefleksi 3 butir).</li>
                    <li>Setiap butir mencatat **Tindakan Guru**, **Perkataan Guru**, serta **Catatan Kesimpulan Supervisi Kepala Sekolah**.</li>
                  </ul>
                </li>
              </ol>
            </div>
          </div>
        </section>

        {/* BAB 6: STANDAR DOKUMEN CETAK & SPESIFIKASI TEKNIS */}
        <section className="space-y-4">
          <h3 className="text-xl font-bold border-b-2 border-black pb-1.5 uppercase tracking-wide">
            BAB 6: SPESIFIKASI CETAK RESMI (A4 & TIMES NEW ROMAN) & KEAMANAN
          </h3>
          <div className="space-y-3 text-sm text-slate-800 text-justify">
            <p>
              Seluruh luaran cetak instrumen pada aplikasi MINDASIH dirancang menggunakan tipografi baku <strong>Times New Roman</strong> dengan tata letak presisi ukuran <strong>A4 Portrait</strong>, memuat:
            </p>
            <ul className="list-disc list-inside space-y-1 text-xs pl-2">
              <li><strong>Kop Surat & Logo Sekolah Resmi</strong> yang diatur terpusat oleh Administrator.</li>
              <li><strong>Tabel Identitas Terstruktur</strong> (Nama Sekolah, Nama Pendidik, Mata Pelajaran, Kelas, Tanggal Analisis).</li>
              <li><strong>Tabel Instrumen Khusus</strong> dengan pembagian kolom berimbang dan perataan teks rapi (*text-justify*).</li>
              <li><strong>Catatan Kesimpulan Supervisi Kepala Sekolah</strong> sebelum blok pengesahan.</li>
              <li><strong>Tanda Tangan Pengesahan</strong> Guru yang Ditelaah dan Kepala Sekolah lengkap dengan NIP dan Tanda Tangan Digital.</li>
            </ul>

            <h4 className="font-bold text-base text-slate-900 mt-4">Spesifikasi Arsitektur Sistem:</h4>
            <ul className="list-disc list-inside space-y-1 text-xs pl-2">
              <li><strong>Framework</strong>: Next.js 15+ dengan Turbopack Compiler dan Tailwind CSS.</li>
              <li><strong>Database</strong>: Supabase PostgreSQL dengan Row-Level Security (RLS) terisolasi per user_id.</li>
              <li><strong>Storage Engine</strong>: Supabase Storage Bucket dengan server-side cleanup otomatis untuk file lawas saat re-upload.</li>
              <li><strong>Cache Engine</strong>: In-Memory TTL Cache Purging untuk optimasi performa dashboard.</li>
            </ul>
          </div>
        </section>

      </div>

      {/* Print Styles */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm 15mm 15mm 15mm;
          }
          body * {
            visibility: hidden;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #printable-area, #printable-area * {
            visibility: visible;
          }
          #printable-area {
            position: static;
            width: 100%;
            margin: 0;
            padding: 0;
          }
          aside, nav { display: none !important; }
        }
      `}} />
    </div>
  );
}
