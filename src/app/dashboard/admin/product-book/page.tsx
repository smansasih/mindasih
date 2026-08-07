"use client";

import { useEffect } from "react";
import { useProfile } from "@/providers/ProfileProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AdminProductBookPage() {
  const router = useRouter();
  const { isSuperAdmin, loading: profileLoading } = useProfile();

  useEffect(() => {
    if (!profileLoading && !isSuperAdmin) {
      router.replace("/dashboard");
    }
  }, [profileLoading, isSuperAdmin, router]);

  const handlePrint = () => {
    if (typeof document !== "undefined") {
      document.title = "Buku_Produk_MINDASIH_SMA_Negeri_1_Sumberasih";
    }
    window.print();
  };

  if (profileLoading || !isSuperAdmin) return null;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 print:pb-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header Control (Hidden in Print) */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 print:hidden">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-xs font-bold text-indigo-600 dark:text-indigo-400 mb-1">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            <span>Akses Khusus Administrator</span>
          </div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            📖 Buku Produk & Dokumen Spesifikasi MINDASIH
          </h1>
          <p className="text-xs text-slate-500">
            Dokumen manual produk resmi, panduan fitur komprehensif 5 peran, metodologi pemetaan, dan spesifikasi teknis.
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
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-md transition flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            <span>Cetak / Unduh PDF</span>
          </button>
        </div>
      </div>

      {/* PRINTABLE DOKUMEN BUKU PRODUK (TANPA KOP & TANPA TANDA TANGAN) */}
      <div className="bg-white text-slate-900 p-8 sm:p-12 print:p-0 rounded-2xl shadow-xl print:shadow-none border border-slate-300 dark:border-slate-700 print:border-none space-y-8 print:space-y-6" id="printable-area">

        {/* COVER BUKU PRODUK */}
        <div className="bg-slate-50 border border-slate-300 rounded-2xl p-8 text-center space-y-4 print:bg-white print:border-black">
          <div className="inline-block px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full font-bold text-xs uppercase tracking-widest print:bg-slate-200 print:text-black">
            Buku Panduan & Dokumentasi Spesifikasi Produk Resmi
          </div>
          <h2 className="text-3xl print:text-2xl font-black text-slate-900 uppercase tracking-tight">
            MINDASIH: Sistem Pemetaan Pola Pikir & Pengembangan Kompetensi Sekolah
          </h2>
          <p className="text-sm text-slate-600 print:text-black max-w-3xl mx-auto leading-relaxed">
            Platform Diagnostik Pola Pikir Pembelajaran Mendalam (Deep Learning) Berbasis 8 Dimensi Profil Lulusan & Teori Growth Mindset Dr. Carol Dweck untuk Super Admin, Kepala Sekolah, Guru, Tendik, dan Siswa.
          </p>
          <div className="pt-4 border-t border-slate-200 print:border-black grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-semibold">
            <div>
              <span className="block text-slate-500">Versi Dokumentasi</span>
              <span className="font-bold text-slate-900">1.0.0 (Spesifikasi Produk)</span>
            </div>
            <div>
              <span className="block text-slate-500">Institusi</span>
              <span className="font-bold text-slate-900">SMAN 1 Sumberasih</span>
            </div>
            <div>
              <span className="block text-slate-500">Hak Akses</span>
              <span className="font-bold text-indigo-700">Khusus Administrator</span>
            </div>
            <div>
              <span className="block text-slate-500">Tanggal Rilis</span>
              <span className="font-bold text-slate-900">5 Agustus 2026</span>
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
              <strong>MINDASIH</strong> (<em>Mindset Assessment & Diagnostic System for Innovative School Growth</em>) dikembangkan secara khusus untuk mendukung transformasi ekosistem pendidikan di SMAN 1 Sumberasih. Platform ini menyediakan alat pemetaan berbasis saintifik untuk mendiagnosis kecenderungan Pola Pikir (<em>Growth Mindset vs Fixed Mindset</em>) serta memetakan ketercapaian 8 Dimensi Profil Lulusan pada seluruh komponen sekolah (Guru, Tenaga Kependidikan, dan Siswa).
            </p>
            
            <h4 className="font-bold text-base text-slate-900 mt-4">1.2 Tujuan Strategis</h4>
            <ol className="list-decimal list-inside space-y-1.5 pl-2">
              <li><strong>Diagnostik Terintegrasi</strong>: Mengukur kecenderungan pola pikir warga sekolah melalui instrumen 3 tahap yang tervalidasi.</li>
              <li><strong>Pengembangan Berkelanjutan</strong>: Mengubah pola pikir terpaku (<em>Fixed Mindset</em>) menjadi bertumbuh (<em>Growth Mindset</em>) melalui siklus Refleksi Diri dan Aksi Nyata.</li>
              <li><strong>Kepemimpinan Berbasis Data (Data-Driven Leadership)</strong>: Menyediakan analitik komprehensif bagi Kepala Sekolah untuk mengambil kebijakan pembinaan yang tepat sasaran.</li>
            </ol>
          </div>
        </section>

        {/* BAB 2: KERANGKA KERJA TEORETIS */}
        <section className="space-y-4">
          <h3 className="text-xl font-bold border-b-2 border-black pb-1.5 uppercase tracking-wide">
            BAB 2: KERANGKA KERJA TEORETIS & METODOLOGI DIAGNOSTIK
          </h3>
          <div className="space-y-3 text-sm leading-relaxed text-slate-800 text-justify">
            <h4 className="font-bold text-base text-slate-900">2.1 Teori Growth Mindset (Dr. Carol S. Dweck, Stanford University)</h4>
            <ul className="list-disc list-inside space-y-1.5 pl-2">
              <li><strong>Growth Mindset (Pola Pikir Bertumbuh)</strong>: Keyakinan dasar bahwa kecerdasan, kompetensi, dan bakat dapat terus dikembangkan melalui usaha pantang menyerah, strategi belajar yang tepat, serta masukan yang konstruktif.</li>
              <li><strong>Fixed Mindset (Pola Pikir Terpaku)</strong>: Keyakinan bahwa kecerdasan dan bakat adalah entitas tetap bawaan lahir yang tidak dapat diubah.</li>
            </ul>

            <h4 className="font-bold text-base text-slate-900 mt-4">2.2 8 Dimensi Profil Lulusan Pembelajaran Mendalam (Deep Learning)</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong className="text-slate-900 block text-sm">1. Spiritual</strong>
                Keimanan, ketakwaan, integritas moral, dan keteladanan etika dalam kehidupan sehari-hari.
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong className="text-slate-900 block text-sm">2. Kebangsaan</strong>
                Kesadaran berbangsa, rasa cinta tanah air, dan rasa tanggung jawab sosial kemasyarakatan.
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong className="text-slate-900 block text-sm">3. Kritis</strong>
                Penalaran objektif, kemampuan analisis mendalam, pemikiran logis, dan pemecahan masalah.
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong className="text-slate-900 block text-sm">4. Kreatif</strong>
                Kemampuan menghasilkan gagasan orisinal, inovasi pembelajaran, dan adaptasi perubahan.
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong className="text-slate-900 block text-sm">5. Kolaboratif</strong>
                Kemampuan bekerja sama dalam tim, sinergi kelompok, dan empati antar sesama warga sekolah.
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong className="text-slate-900 block text-sm">6. Komunikatif</strong>
                Efektivitas menyampaikan gagasan secara lisan/tulisan serta menyimak masukan dengan baik.
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong className="text-slate-900 block text-sm">7. Mandiri</strong>
                Otonomi kerja/belajar, regulasi emosi, resiliensi, dan ketangguhan menghadapi hambatan.
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong className="text-slate-900 block text-sm">8. Sehat</strong>
                Keseimbangan kesehatan fisik, kebugaran, dan kesejahteraan emosional (well-being).
              </div>
            </div>
          </div>
        </section>

        {/* BAB 3: RINCIAN FITUR KOMPREHENSIF 5 PERAN PENGGUNA */}
        <section className="space-y-6">
          <h3 className="text-xl font-bold border-b-2 border-black pb-1.5 uppercase tracking-wide">
            BAB 3: RINCIAN FITUR KOMPREHENSIF BERDASARKAN PERAN PENGGUNA
          </h3>

          {/* 3.1 SUPER ADMIN */}
          <div className="p-5 border border-indigo-200 bg-indigo-50/50 rounded-2xl space-y-3">
            <h4 className="font-black text-lg text-indigo-900 border-b border-indigo-200 pb-2">
              3.1 Peran Super Admin (Manajemen & Tata Kelola Sistem)
            </h4>
            <ul className="list-disc list-inside space-y-2 text-xs text-slate-800">
              <li><strong>Manajemen Pengguna (User Management)</strong>: Menambah pengguna baru (Siswa, Guru, Tendik, Kepala Sekolah) secara manual atau impot data massal, mengedit profil, dan memfilter berdasarkan kelas/role.</li>
              <li><strong>Reset Password Pengguna</strong>: Tombol reset instan untuk mengembalikan password akun yang lupa kembali ke password default awal.</li>
              <li><strong>Manajemen Instrumen & Bank Soal</strong>: Mengelola butir soal Tahap 1 (Biner PPT/PPB), Tahap 2 (Likert 8 Dimensi), dan Tahap 3 (Validasi Konsistensi).</li>
              <li><strong>Pengaturan Sistem & Konfigurasi Sekolah (`/dashboard/admin/config`)</strong>: Mengatur nama sekolah, tahun ajaran, semester aktif, upload logo sekolah/aplikasi, serta mengunggah **Tanda Tangan Digital Kepala Sekolah**.</li>
              <li><strong>Maintenance Mode</strong>: Penguncian akses instrumen sementara saat dilakukan update data instrumen.</li>
              <li><strong>Buku Produk Khusus Admin (`/dashboard/admin/product-book`)</strong>: Halaman dokumentasi manual dan cetak PDF resmi produk MINDASIH.</li>
            </ul>
          </div>

          {/* 3.2 KEPALA SEKOLAH */}
          <div className="p-5 border border-emerald-200 bg-emerald-50/50 rounded-2xl space-y-3">
            <h4 className="font-black text-lg text-emerald-900 border-b border-emerald-200 pb-2">
              3.2 Peran Kepala Sekolah (Data-Driven Leadership & Coaching)
            </h4>
            <ul className="list-disc list-inside space-y-2 text-xs text-slate-800">
              <li><strong>Monitoring Progres Pengisian (`/dashboard/headmaster/progress`)</strong>: Pantau persentase penyelesaian pengisian instrumen 3 tahap secara real-time per kelas/jabatan.</li>
              <li><strong>Analisa Pemetaan Pola Pikir Sekolah (`/dashboard/headmaster/analysis`)</strong>: Pantau 4 Card Statistik (*Growth Mindset, Growth Fixed, Fixed Growth, Fixed Mindset*), Indeks Growth Mindset Sekolah (0 - 100%), dan Pie Chart distribusi populasi.</li>
              <li><strong>Supervisi Coaching Jurnal Refleksi (`/dashboard/headmaster/supervision`)</strong>: Membaca refleksi guru/tendik dan memberikan umpan balik coaching (*Feedback Catatan Pembinaan*) langsung di jurnal staf.</li>
              <li><strong>Supervisi Aksi Nyata (`/dashboard/headmaster/follow-up`)</strong>: Memantau target tindakan spesifik dan persetujuan indikator aksi nyata guru/tendik.</li>
              <li><strong>Cetak Laporan Rekapitulasi Resmi (`/dashboard/headmaster/reports`)</strong>: Cetak 5 jenis laporan resmi PDF/A4 lengkap dengan Kop Surat dan Tanda Tangan Digital Kepala Sekolah.</li>
            </ul>
          </div>

          {/* 3.3 GURU */}
          <div className="p-5 border border-blue-200 bg-blue-50/50 rounded-2xl space-y-3">
            <h4 className="font-black text-lg text-blue-900 border-b border-blue-200 pb-2">
              3.3 Peran Guru (Refleksi Pedagogik & Inovasi Pembelajaran)
            </h4>
            <ul className="list-disc list-inside space-y-2 text-xs text-slate-800">
              <li><strong>Pengisian Instrumen 3 Tahap</strong>: Selesaikan pengisian Tahap 1, 2, dan 3 secara teratur.</li>
              <li><strong>Hasil Pemetaan & Radar Chart 8 Dimensi (`/dashboard/results`)</strong>: Menyajikan 3 Card Pemetaan Horizontal, Grafik Radar 8 Dimensi, **Kekuatan Utama**, **Area Pengembangan Prioritas** dengan pemantik kesadaran diri (*Self-Awareness Prompt*).</li>
              <li><strong>Rekomendasi Tindak Lanjut Pedagogik</strong>: 3 rekomendasi taktis berorientasi mengajar (misal: penerapan *Formative Assessment*, refleksi Kombel/MGMP, pembiasaan Growth Mindset di kelas).</li>
              <li><strong>Jurnal Refleksi Diri (`/dashboard/reflection`)</strong>: Menulis cerita tantangan kelas, mengurai suara *Fixed Mindset*, mengubahnya menjadi suara *Growth Mindset*, serta menerima umpan balik coaching Kepala Sekolah.</li>
              <li><strong>Rencana Aksi Nyata (`/dashboard/action-plan`)</strong>: Menyusun target spesifik, indikator keberhasilan, dan batas waktu inovasi mengajar.</li>
            </ul>
          </div>

          {/* 3.4 TENDIK */}
          <div className="p-5 border border-amber-200 bg-amber-50/50 rounded-2xl space-y-3">
            <h4 className="font-black text-lg text-amber-900 border-b border-amber-200 pb-2">
              3.4 Peran Tenaga Kependidikan / Tendik (Pelayanan Birokrasi & Staf)
            </h4>
            <ul className="list-disc list-inside space-y-2 text-xs text-slate-800">
              <li><strong>Pengisian Instrumen 3 Tahap</strong>: Pengisian instrumen diagnostik khusus ruang lingkup staf birokrasi dan pelayanan sekolah.</li>
              <li><strong>Hasil Pemetaan & Radar Chart 8 Dimensi</strong>: Evaluasi kekuatan pada dimensi *Kolaboratif, Komunikatif, Mandiri, Sehat*.</li>
              <li><strong>Rekomendasi Tindak Lanjut Pelayanan</strong>: Panduan taktis peningkatan efisiensi layanan administrasi sekolah dan adopsi aplikasi digital.</li>
              <li><strong>Jurnal Refleksi Staf & Aksi Nyata Pelayanan</strong>: Refleksi hambatan pelayanan dan penyusunan rencana aksi perbaikan layanan publik sekolah.</li>
            </ul>
          </div>

          {/* 3.5 SISWA */}
          <div className="p-5 border border-purple-200 bg-purple-50/50 rounded-2xl space-y-3">
            <h4 className="font-black text-lg text-purple-900 border-b border-purple-200 pb-2">
              3.5 Peran Siswa (Ketangguhan Akademik & Belajar Mandiri)
            </h4>
            <ul className="list-disc list-inside space-y-2 text-xs text-slate-800">
              <li><strong>Pengisian Instrumen 3 Tahap</strong>: Antarmuka sederhana dan ramah siswa untuk mengenali pola pikir diri.</li>
              <li><strong>Hasil Pemetaan & Visualisasi Radar Chart</strong>: Memahami keunggulan 8 Dimensi Profil Lulusan pribadi (Kritis, Kreatif, Mandiri, dll).</li>
              <li><strong>Rekomendasi Belajar Mandiri</strong>: Langkah taktis dalam menghadapi kesulitan belajar (misal: teknik bertanya saat tidak paham, strategi mengatasi rasa takut salah saat tes).</li>
              <li><strong>Jurnal Refleksi Belajar Siswa</strong>: Ruang pribadi siswa untuk melatih pikiran positif dan ketangguhan akademik (*Growth Mindset*).</li>
            </ul>
          </div>
        </section>

        {/* BAB 4: METODOLOGI & ALGORITMA SCORING */}
        <section className="space-y-4">
          <h3 className="text-xl font-bold border-b-2 border-black pb-1.5 uppercase tracking-wide">
            BAB 4: METODOLOGI DIAGNOSTIK 3 TAHAP & ALGORITMA SCORING
          </h3>
          <div className="space-y-4 text-sm text-slate-800 leading-relaxed text-justify">
            <h4 className="font-bold text-base text-slate-900">4.1 Algoritma 4 Klasifikasi Mindset</h4>
            <div className="grid grid-cols-2 gap-3 text-xs font-semibold">
              <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-lg">
                <span className="font-black text-emerald-800 text-sm block">1. Growth Mindset (G)</span>
                Skor Tahap 2 ≥ 80%. Orientasi bertumbuh sangat dominan dan konsisten di semua tahap.
              </div>
              <div className="p-3 bg-indigo-50 border border-indigo-300 rounded-lg">
                <span className="font-black text-indigo-800 text-sm block">2. Growth Fixed Mindset (GF)</span>
                Skor Tahap 2 60% - 79%. Dominan bertumbuh, namun masih memiliki aspek Fixed pada dimensi tertentu.
              </div>
              <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg">
                <span className="font-black text-amber-800 text-sm block">3. Fixed Growth Mindset (FG)</span>
                Skor Tahap 2 40% - 59%. Dominan terpaku, tetapi mulai menunjukkan benih Growth Mindset pada dimensi unggulan.
              </div>
              <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg">
                <span className="font-black text-rose-800 text-sm block">4. Fixed Mindset (F)</span>
                Skor Tahap 2 &lt; 40%. Cenderung terpaku dan memerlukan coaching pendampingan intensif.
              </div>
            </div>

            <h4 className="font-bold text-base text-slate-900 mt-4">4.2 Formulasi Indeks Growth Mindset Sekolah</h4>
            <div className="p-4 bg-slate-100 border border-slate-300 rounded-xl text-center font-mono text-xs">
              Indeks Growth Mindset Sekolah (%) = ( Total Skor Tahap 2 Terkumpul / (Total Responden Target x 60) ) x 100%
            </div>
          </div>
        </section>

        {/* BAB 5: SPESIFIKASI TEKNIS & KEAMANAN */}
        <section className="space-y-4">
          <h3 className="text-xl font-bold border-b-2 border-black pb-1.5 uppercase tracking-wide">
            BAB 5: SPESIFIKASI TEKNIS & KEAMANAN DATA
          </h3>
          <div className="space-y-3 text-sm text-slate-800">
            <ul className="list-disc list-inside space-y-2 pl-2">
              <li><strong>Framework Runtime</strong>: Next.js 15+ dengan compiler Turbopack.</li>
              <li><strong>Database & Security</strong>: Supabase PostgreSQL dengan kebijakan <em>Row Level Security (RLS)</em> yang membatasi isolasi data antar pengguna secara ketat.</li>
              <li><strong>Caching Engine</strong>: In-Memory TTL Cache Purging (`src/lib/cache.ts`) untuk responsivitas instan tanpa overload database.</li>
              <li><strong>Export & PDF Engine</strong>: Media query `@media print` presisi A4 Portrait dan dynamic import SheetJS (`xlsx`) untuk ekspor data Excel kilat.</li>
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
