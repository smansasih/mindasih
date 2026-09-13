"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useProfile } from "@/providers/ProfileProvider";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { setDocumentPrintTitle } from "@/lib/print-helpers";

type MetadataLK = {
  nomorLK: string;
  namaPeserta: string;
  namaSekolah: string;
  kabupaten: string;
  fase: string;
  tanggalDokumen: string;
};

type Bagian1Item = {
  komponen: string;
  rumusanSebelumnya: string;
  masukanWarga: string;
  perbaikan: string;
  rumusanFinal: string;
};

type Bagian2Item = {
  komponen: string;
  program: string;
  kegiatan: string;
  tujuanKegiatan: string;
  kaitanPPB: string;
};

type Bagian3Item = {
  program: string;
  kegiatan: string;
  indikatorKeberhasilan: string;
  masukRKS: "Ya" | "Tidak" | string;
  masukRKAS: "Ya" | "Tidak" | string;
  keterangan: string;
};

type Bagian4Item = {
  programPrioritas: string;
  alasanPrioritas: string;
  dampakVisiMisi: string;
};

export default function VisionMissionIntegrationSection() {
  const { profile, isHeadmaster, isSuperAdmin, isAdmin } = useProfile();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<"lk07" | "sources" | "print">("lk07");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSavedInDb, setIsSavedInDb] = useState(false);

  // LK 07 State
  const [metadata, setMetadata] = useState<MetadataLK>({
    nomorLK: "LK 07. Review, Finalisasi, dan Integrasi Visi, Misi, dan Tujuan Satuan Pendidikan Dalam Perencanaan Satuan Pendidikan",
    namaPeserta: "",
    namaSekolah: "",
    kabupaten: "Probolinggo",
    fase: "Implementasi",
    tanggalDokumen: "",
  });

  const [bagian1, setBagian1] = useState<Bagian1Item[]>([]);
  const [bagian2, setBagian2] = useState<Bagian2Item[]>([]);
  const [bagian3, setBagian3] = useState<Bagian3Item[]>([]);
  const [bagian4, setBagian4] = useState<Bagian4Item[]>([]);

  // Source feeds from LK 05 & LK 06
  const [sourceData, setSourceData] = useState<{ lk05: any; lk06: any }>({ lk05: null, lk06: null });
  const [headmasterSignatureUrl, setHeadmasterSignatureUrl] = useState<string | null>(null);
  const [headmasterNip, setHeadmasterNip] = useState<string>("-");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (!token) return;

      const res = await fetch("/api/headmaster/vision-mission-integration", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await res.json();

      if (result.success && result.data) {
        const { savedLkData, isSaved, sources, headmasterSignatureUrl, headmasterNip } = result.data;

        setIsSavedInDb(Boolean(isSaved));

        if (savedLkData) {
          setMetadata(savedLkData.metadata || {});
          setBagian1(savedLkData.bagian1 || []);
          setBagian2(savedLkData.bagian2 || []);
          setBagian3(savedLkData.bagian3 || []);
          setBagian4(savedLkData.bagian4 || []);
        }

        if (sources) {
          setSourceData(sources);
        }

        setHeadmasterSignatureUrl(headmasterSignatureUrl);
        setHeadmasterNip(headmasterNip || "-");
      }
    } catch (err) {
      console.error("Gagal memuat LK 07:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!profile) return;
    if (!isHeadmaster && !isSuperAdmin && !isAdmin) {
      router.replace("/dashboard");
      return;
    }
    loadData();
  }, [profile, isHeadmaster, isSuperAdmin, isAdmin]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (!token) throw new Error("Sesi login berakhir.");

      const payload = {
        metadata,
        bagian1,
        bagian2,
        bagian3,
        bagian4,
      };

      const res = await fetch("/api/headmaster/vision-mission-integration", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (!result.success) throw new Error(result.message || "Gagal menyimpan.");

      setIsSavedInDb(true);
      showToast("✓ Dokumen LK 07 Review, Finalisasi & Integrasi Visi Misi berhasil disimpan ke sistem!");
    } catch (err: any) {
      alert("Gagal menyimpan data: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    setDocumentPrintTitle(`LK07_Integrasi_Visi_Misi_${metadata.namaSekolah || "Sekolah"}`, metadata.namaPeserta || "Kepala_Sekolah");
    window.print();
  };

  // Helper: Fuse & Synthesize Data from LK 05 (Aspirasi) & LK 06 (Perumusan RPP)
  const fuseFromLk05And06 = () => {
    const lk05 = sourceData.lk05;
    const lk06 = sourceData.lk06;

    // Extract masukan warga from LK 05
    let aspirasiGuru = "Pelatihan Pembelajaran Mendalam dan media interaktif.";
    let aspirasiSiswa = "Suasana belajar kontekstual dan fasilitas bakat minat.";
    let aspirasiOrtu = "Komunikasi intensif perkembangan akhlak dan akademik.";
    let aspirasiKomite = "Kemitraan dunia usaha dan masyarakat sekitar.";

    if (lk05 && Array.isArray(lk05.bagian1)) {
      const g = lk05.bagian1.find((b: any) => b.kelompok?.toLowerCase().includes("guru"));
      const s = lk05.bagian1.find((b: any) => b.kelompok?.toLowerCase().includes("didik") || b.kelompok?.toLowerCase().includes("siswa"));
      const o = lk05.bagian1.find((b: any) => b.kelompok?.toLowerCase().includes("tua") || b.kelompok?.toLowerCase().includes("wali"));
      const k = lk05.bagian1.find((b: any) => b.kelompok?.toLowerCase().includes("komite") || b.kelompok?.toLowerCase().includes("masyarakat"));
      if (g?.aspirasi) aspirasiGuru = g.aspirasi;
      if (s?.aspirasi) aspirasiSiswa = s.aspirasi;
      if (o?.aspirasi) aspirasiOrtu = o.aspirasi;
      if (k?.aspirasi) aspirasiKomite = k.aspirasi;
    }

    // Extract rumusan dari LK 06
    let rumusanSebelumVisi = "Terwujudnya peserta didik yang beriman, berilmu, dan berdaya saing.";
    let rumusanFinalVisi = "Terwujudnya Insan Pembelajar Sepanjang Hayat yang Berkarakter Luhur, Unggul dalam Mutu, Adaptif terhadap Inovasi, dan Berwawasan Global.";
    let rumusanFinalMisi = "1. Menyelenggarakan Pembelajaran Mendalam yang kontekstual dan bermakna. 2. Membangun ekosistem sekolah yang aman, inklusif, dan ramah anak. 3. Memperkuat kemitraan strategis dengan orang tua dan masyarakat.";
    let rumusanFinalTujuan = "1. 100% pendidik menerapkan asesmen autentik diferensiasi. 2. Terwujudnya lulusan yang mandiri, kritis, dan berintegritas tinggi.";

    if (lk06 && Array.isArray(lk06.bagian3)) {
      const v = lk06.bagian3.find((b: any) => b.komponen === "Visi");
      const m = lk06.bagian3.find((b: any) => b.komponen === "Misi");
      const t = lk06.bagian3.find((b: any) => b.komponen === "Tujuan");
      if (v?.rumusanSaatIni) rumusanSebelumVisi = v.rumusanSaatIni;
      if (v?.rumusanBaru) rumusanFinalVisi = v.rumusanBaru;
      if (m?.rumusanBaru) rumusanFinalMisi = m.rumusanBaru;
      if (t?.rumusanBaru) rumusanFinalTujuan = t.rumusanBaru;
    }

    setBagian1([
      {
        komponen: "Visi",
        rumusanSebelumnya: rumusanSebelumVisi,
        masukanWarga: `Guru: ${aspirasiGuru}; Siswa: ${aspirasiSiswa}`,
        perbaikan: "Penyelarasan pada penguatan kemandirian nalar kritis, karakter luhur, dan Pembelajaran Mendalam (Deep Learning).",
        rumusanFinal: rumusanFinalVisi,
      },
      {
        komponen: "Misi",
        rumusanSebelumnya: "Melaksanakan proses belajar mengajar secara efektif dan meningkatkan mutu.",
        masukanWarga: `Orang Tua: ${aspirasiOrtu}; Komite: ${aspirasiKomite}`,
        perbaikan: "Menjabarkan langkah konkret penciptaan iklim kelas aman, diferensiasi kurikulum, dan sinergi kemitraan eksternal.",
        rumusanFinal: rumusanFinalMisi,
      },
      {
        komponen: "Tujuan",
        rumusanSebelumnya: "Meningkatkan persentase kelulusan dan prestasi siswa.",
        masukanWarga: "Penguatan kompetensi esensial, karakter integritas, dan literasi digital.",
        perbaikan: "Mengukur ketercapaian 8 Dimensi Profil Lulusan dan kesiapan masa depan murid.",
        rumusanFinal: rumusanFinalTujuan,
      },
    ]);

    setBagian2([
      {
        komponen: "Visi",
        program: "Penguatan Mutu & Diferensiasi Pembelajaran Mendalam (Deep Learning)",
        kegiatan: "Workshop berkala perancangan modul ajar diferensiasi dan telaah PPB tingkat MGMP.",
        tujuanKegiatan: "Meningkatkan kompetensi guru dalam merancang pengalaman belajar kontekstual dan bermakna.",
        kaitanPPB: "Mendukung prinsip belajar bermakna, menumbuhkan nalar kritis, dan kemandirian murid.",
      },
      {
        komponen: "Misi",
        program: "Pengembangan Budaya Positif & Lingkungan Belajar Inklusif",
        kegiatan: "Program Sekolah Ramah Anak, Deklarasi Anti-Bullying, dan Pojok Konseling Sahabat Siswa.",
        tujuanKegiatan: "Menciptakan rasa aman, nyaman, dan bahagia bagi seluruh murid saat belajar di sekolah.",
        kaitanPPB: "Membangun iklim kelas yang aman psikologis sehingga murid aktif mengeksplorasi ide.",
      },
      {
        komponen: "Tujuan",
        program: "Kemitraan Strategis Trisentra Pendidikan & Digitalisasi Sekolah",
        kegiatan: "Forum Paguyuban Kelas Triwulanan, MoU Kemitraan DUDI, dan Optimalisasi Portal MINDASIH.",
        tujuanKegiatan: "Menyelaraskan pendampingan tumbuh kembang murid antara sekolah, orang tua, dan mitra masyarakat.",
        kaitanPPB: "Menyediakan konteks belajar dunia nyata (real-world learning) bagi murid.",
      },
    ]);

    setBagian3([
      {
        program: "Penguatan Mutu & Diferensiasi Pembelajaran Mendalam",
        kegiatan: "In-House Training (IHT) Perancangan Asesmen Autentik & Modul Ajar PPB",
        indikatorKeberhasilan: "100% guru menyusun modul ajar terintegrasi PPB dan terlaksana supervisi klinis.",
        masukRKS: "Ya",
        masukRKAS: "Ya",
        keterangan: "Alokasi anggaran narasumber & konsumsi kegiatan IHT.",
      },
      {
        program: "Pengembangan Budaya Positif & Sekolah Ramah Anak",
        kegiatan: "Kampanye Profil Pelajar Pancasila & Sosialisasi Disiplin Positif",
        indikatorKeberhasilan: "Zero insiden kekerasan/perundungan di lingkungan sekolah.",
        masukRKS: "Ya",
        masukRKAS: "Ya",
        keterangan: "Pengadaan media sosialisasi & banner edukasi.",
      },
      {
        program: "Kemitraan Komite & Digitalisasi Sekolah",
        kegiatan: "Gelar Karya Projek Penguatan Profil Murid (P5) & Pertemuan Paguyuban",
        indikatorKeberhasilan: "Terselenggaranya pameran karya kolaboratif sekolah dan komite 2x per tahun.",
        masukRKS: "Ya",
        masukRKAS: "Ya",
        keterangan: "Dukungan operasional pameran & logistik.",
      },
    ]);

    setBagian4([
      {
        programPrioritas: "In-House Training (IHT) Supervisi Klinis & Perancangan Modul Ajar PPB",
        alasanPrioritas: "Kualitas guru di kelas merupakan faktor penentu utama keberhasilan implementasi Pembelajaran Mendalam.",
        dampakVisiMisi: "Langsung berdampak pada transformasi metode mengajar dan pemikiran kritis seluruh peserta didik.",
      },
      {
        programPrioritas: "Penataan Lingkungan Kelas Nyaman & Digitalisasi Pembelajaran",
        alasanPrioritas: "Kenyamanan fasilitas dan sarana digital menjadi aspirasi paling dominan dari peserta didik.",
        dampakVisiMisi: "Meningkatkan motivasi intrinsik dan keaktifan murid di ruang kelas.",
      },
    ]);

    setActiveTab("lk07");
    showToast("⚡ Berhasil memadukan data dari LK 05 (Aspirasi) dan LK 06 (Perumusan Visi Misi RPP) ke dalam LK 07!");
  };

  const loadExampleTemplate = () => {
    setBagian1([
      {
        komponen: "Visi",
        rumusanSebelumnya: "Terwujudnya sekolah unggul dalam prestasi dan berakhlak mulia.",
        masukanWarga: "Warga sekolah menghendaki penekanan pada nalar kritis, karakter luhur, dan adaptif inovatif.",
        perbaikan: "Menyelaraskan dengan prinsip Pembelajaran Mendalam dan 8 Dimensi Profil Lulusan.",
        rumusanFinal: "Terwujudnya Insan Pembelajar yang Beriman dan Bertaqwa, Berkarakter Unggul, Bernalar Kritis, dan Adaptif terhadap Perkembangan Zaman.",
      },
      {
        komponen: "Misi",
        rumusanSebelumnya: "Menyelenggarakan kegiatan belajar mengajar secara teratur.",
        masukanWarga: "Diperlukan lingkungan sekolah yang aman dari perundungan dan metode belajar yang menyenangkan.",
        perbaikan: "Menguraikan aksi nyata penciptaan iklim belajar positif dan kolaboratif.",
        rumusanFinal: "1. Menyelenggarakan Pembelajaran Mendalam yang berpusat pada murid. 2. Mewujudkan ekosistem sekolah yang aman, inklusif, dan ramah anak. 3. Membangun sinergi kemitraan bersama orang tua dan masyarakat.",
      },
      {
        komponen: "Tujuan",
        rumusanSebelumnya: "Meningkatkan perolehan nilai akademik siswa.",
        masukanWarga: "Fokus pada kemandirian dan kecakapan hidup (life skills) murid.",
        perbaikan: "Mengukur ketercapaian kompetensi esensial dan portofolio karya nyata.",
        rumusanFinal: "1. Seluruh pendidik menerapkan pembelajaran diferensiasi. 2. Menghasilkan lulusan yang berintegritas dan siap melanjutkan pendidikan.",
      },
    ]);

    setBagian2([
      {
        komponen: "Visi",
        program: "Transformasi Pembelajaran Berbasis Projek & Nalar Kritis",
        kegiatan: "Workshop penyusunan LKPD kontekstual dan telaah RPP berorientasi PPB.",
        tujuanKegiatan: "Meningkatkan kemampuan guru merancang pembelajaran yang menantang dan memotivasi murid.",
        kaitanPPB: "Mendorong pemahaman mendalam bukan sekadar menghafal materi.",
      },
      {
        komponen: "Misi",
        program: "Penguatan Budaya Positif Sekolah",
        kegiatan: "Pembiasaan 5S, kegiatan literasi pagi, dan konseling sebaya.",
        tujuanKegiatan: "Menumbuhkan karakter kepemimpinan dan empati pada murid.",
        kaitanPPB: "Membangun relasi saling percaya antara guru dan murid.",
      },
    ]);

    setBagian3([
      {
        program: "Transformasi Pembelajaran Berbasis Projek",
        kegiatan: "Workshop Penulisan Modul Ajar PPB",
        indikatorKeberhasilan: "100% guru tuntas menyusun modul ajar telaah PPB.",
        masukRKS: "Ya",
        masukRKAS: "Ya",
        keterangan: "Anggaran honorarium narasumber & sertifikat.",
      },
      {
        program: "Penguatan Budaya Positif Sekolah",
        kegiatan: "Deklarasi Sekolah Ramah Anak & Anti Perundungan",
        indikatorKeberhasilan: "Terbentuknya Tim Pencegahan dan Penanganan Kekerasan (TPPK).",
        masukRKS: "Ya",
        masukRKAS: "Ya",
        keterangan: "Pengadaan rompi & banner TPPK.",
      },
    ]);

    setBagian4([
      {
        programPrioritas: "Workshop Penulisan Modul Ajar PPB",
        alasanPrioritas: "Kesiapan guru menjadi fondasi utama kesuksesan visi dan misi sekolah.",
        dampakVisiMisi: "Terwujudnya proses pembelajaran aktif yang menginspirasi murid.",
      },
    ]);

    showToast("📋 Template standar LK 07 berhasil dimuat.");
  };

  const handleClearForm = () => {
    if (!confirm("Kosongkan seluruh isian formulir LK 07?")) return;
    setBagian1([
      { komponen: "Visi", rumusanSebelumnya: "", masukanWarga: "", perbaikan: "", rumusanFinal: "" },
      { komponen: "Misi", rumusanSebelumnya: "", masukanWarga: "", perbaikan: "", rumusanFinal: "" },
      { komponen: "Tujuan", rumusanSebelumnya: "", masukanWarga: "", perbaikan: "", rumusanFinal: "" },
    ]);
    setBagian2([
      { komponen: "Visi", program: "", kegiatan: "", tujuanKegiatan: "", kaitanPPB: "" },
      { komponen: "Misi", program: "", kegiatan: "", tujuanKegiatan: "", kaitanPPB: "" },
      { komponen: "Tujuan", program: "", kegiatan: "", tujuanKegiatan: "", kaitanPPB: "" },
    ]);
    setBagian3([{ program: "", kegiatan: "", indikatorKeberhasilan: "", masukRKS: "Ya", masukRKAS: "Ya", keterangan: "" }]);
    setBagian4([{ programPrioritas: "", alasanPrioritas: "", dampakVisiMisi: "" }]);
    showToast("Formulir LK 07 telah dikosongkan.");
  };

  // Helper row management
  const addBagian2Row = () => {
    setBagian2([...bagian2, { komponen: "Visi/Misi/Tujuan", program: "", kegiatan: "", tujuanKegiatan: "", kaitanPPB: "" }]);
  };
  const removeBagian2Row = (idx: number) => {
    if (bagian2.length <= 1) return;
    setBagian2(bagian2.filter((_, i) => i !== idx));
  };
  const addBagian3Row = () => {
    setBagian3([...bagian3, { program: "", kegiatan: "", indikatorKeberhasilan: "", masukRKS: "Ya", masukRKAS: "Ya", keterangan: "" }]);
  };
  const removeBagian3Row = (idx: number) => {
    if (bagian3.length <= 1) return;
    setBagian3(bagian3.filter((_, i) => i !== idx));
  };
  const addBagian4Row = () => {
    setBagian4([...bagian4, { programPrioritas: "", alasanPrioritas: "", dampakVisiMisi: "" }]);
  };
  const removeBagian4Row = (idx: number) => {
    if (bagian4.length <= 1) return;
    setBagian4(bagian4.filter((_, i) => i !== idx));
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* ======================================================== */}
      {/* HEADER & TOP ACTION BAR                                  */}
      {/* ======================================================== */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-xs border border-emerald-200 dark:border-emerald-800">
              LK 07
            </span>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
              Integrasi Visi Misi Tujuan
            </h2>
            {isSavedInDb && (
              <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-extrabold">
                ✓ LK 07 Tersimpan
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Perpaduan hasil aspirasi warga sekolah (LK 05) dan perumusan telaah RPP (LK 06) ke dalam RKS & RKAS sekolah.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={fuseFromLk05And06}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-500 hover:to-emerald-500 text-white text-xs font-bold transition shadow-md shadow-indigo-500/20 flex items-center gap-1.5"
            title="Padukan otomatis data aspirasi warga (LK 05) dan perumusan visi misi (LK 06)"
          >
            <span>⚡</span>
            <span>Padukan Data LK 05 & LK 06</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center gap-1.5 border border-slate-300 dark:border-slate-700"
          >
            <span>🖨️</span>
            <span>Cetak PDF</span>
          </button>

          {activeTab === "lk07" && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-md shadow-emerald-600/20 disabled:opacity-50 flex items-center gap-1.5"
            >
              {saving ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <span>💾</span>
                  <span>Simpan LK 07</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Toast */}
      {toastMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100 text-xs font-bold animate-in fade-in flex items-center justify-between shadow-sm print:hidden">
          <div className="flex items-center gap-2">
            <span className="text-base">📢</span>
            <span>{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage(null)} className="text-emerald-600 hover:text-emerald-800 text-xs">
            ✕
          </button>
        </div>
      )}

      {/* ======================================================== */}
      {/* TABS NAVIGATION                                          */}
      {/* ======================================================== */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto print:hidden">
        <button
          onClick={() => setActiveTab("lk07")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "lk07"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60"
          }`}
        >
          <span>📑</span>
          <span>Lembar Kerja LK 07</span>
          {isSavedInDb && <span className="w-2 h-2 rounded-full bg-emerald-400"></span>}
        </button>

        <button
          onClick={() => setActiveTab("sources")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "sources"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60"
          }`}
        >
          <span>🔄</span>
          <span>Sumber Data: Perpaduan LK 05 & LK 06</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            Terpadu
          </span>
        </button>

        <button
          onClick={() => setActiveTab("print")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeTab === "print"
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
              : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60"
          }`}
        >
          <span>🖨️</span>
          <span>Pratinjau Cetak Resmi</span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* TAB 2: SUMBER DATA PERPADUAN LK 05 & LK 06               */}
      {/* ======================================================== */}
      {activeTab === "sources" && (
        <div className="space-y-4 print:hidden animate-in fade-in duration-200">
          <div className="glass-card p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>🔄</span>
                <span>Analisis Perpaduan Data: Aspirasi Warga (LK 05) & Perumusan RPP (LK 06)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Perpaduan antara aspirasi seluruh warga sekolah dengan telaah praktik pembelajaran untuk ditransformasikan ke RKS dan RKAS.
              </p>
            </div>
            <button
              onClick={fuseFromLk05And06}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              <span>⚡ Terapkan ke LK 07</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Card Source 1: LK 05 */}
            <div className="glass-card p-5 rounded-2xl space-y-3 border-l-4 border-l-indigo-600 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                  Sumber 1: LK 05 Aspirasi Warga
                </span>
              </div>
              <h4 className="font-black text-sm text-slate-900 dark:text-white">
                Aspirasi & Isu Strategis Warga Satuan Pendidikan
              </h4>
              <p className="text-xs text-slate-500">
                Memuat pemetaan harapan dan permasalahan dari Guru, Peserta Didik, Orang Tua, Komite/Masyarakat, dan Tendik.
              </p>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1.5">
                <div className="font-bold text-slate-700 dark:text-slate-300">Temuan Utama LK 05:</div>
                <p className="text-slate-600 dark:text-slate-400 italic">
                  {sourceData.lk05?.bagian3?.[0]?.temuanUtama || "Keinginan terwujudnya pembelajaran variatif dan lingkungan sekolah aman serta kemitraan orang tua yang erat."}
                </p>
              </div>
            </div>

            {/* Card Source 2: LK 06 */}
            <div className="glass-card p-5 rounded-2xl space-y-3 border-l-4 border-l-emerald-600 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                  Sumber 2: LK 06 Praktik Pembelajaran
                </span>
              </div>
              <h4 className="font-black text-sm text-slate-900 dark:text-white">
                Rumusan Visi, Misi & Tujuan Terintegrasi RPP
              </h4>
              <p className="text-xs text-slate-500">
                Memuat analisis keselarasan RPP guru dengan prinsip Pembelajaran Mendalam (Deep Learning).
              </p>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1.5">
                <div className="font-bold text-slate-700 dark:text-slate-300">Rumusan Baru Visi (LK 06):</div>
                <p className="text-slate-600 dark:text-slate-400 italic font-medium">
                  {sourceData.lk06?.bagian3?.[0]?.rumusanBaru || "Terwujudnya Insan Pembelajar Sepanjang Hayat yang Berkarakter Luhur, Unggul dalam Mutu, Adaptif terhadap Inovasi, dan Berwawasan Global."}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 1 & 3: FORMULIR LK 07 & PRATINJAU CETAK              */}
      {/* ======================================================== */}
      {(activeTab === "lk07" || activeTab === "print") && (
        <div className="space-y-6">
          {/* Quick Toolbar for LK 07 Editor */}
          {activeTab === "lk07" && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs print:hidden">
              <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-medium">
                <span>📌 Status Dokumen:</span>
                <span className={`font-bold ${isSavedInDb ? "text-emerald-600" : "text-amber-600"}`}>
                  {isSavedInDb ? "Tersimpan Permanen di Sistem" : "Draf / Belum Disimpan"}
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={fuseFromLk05And06}
                  className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-bold hover:bg-indigo-100 transition"
                  title="Otomatis padukan data dari LK 05 dan LK 06"
                >
                  ⚡ Padukan dari LK 05 & LK 06
                </button>

                <button
                  type="button"
                  onClick={loadExampleTemplate}
                  className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-300 dark:hover:bg-slate-700 transition"
                  title="Gunakan contoh teks sesuai pedoman LK 07"
                >
                  📋 Contoh Template
                </button>

                <button
                  type="button"
                  onClick={handleClearForm}
                  className="px-3 py-1.5 rounded-xl text-rose-600 dark:text-rose-400 font-bold hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                  title="Kosongkan seluruh isian formulir"
                >
                  🗑️ Kosongkan
                </button>
              </div>
            </div>
          )}

          {/* Official LK 07 Document Container */}
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8 print:p-0 print:border-none print:shadow-none print:bg-white print:text-black">
            {/* Header Document */}
            <div className="border-b-2 border-slate-900 dark:border-slate-100 pb-4 text-center space-y-1.5 print:border-black">
              <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white uppercase print:text-black">
                {metadata.nomorLK}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium print:text-gray-700">
                Penyelarasan Visi, Misi, dan Tujuan Satuan Pendidikan ke dalam Dokumen Rencana Kerja Sekolah (RKS) & RKAS
              </p>
            </div>

            {/* Metadata Box */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-950/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 print:bg-transparent print:border print:border-black print:p-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold w-36 shrink-0 text-slate-700 dark:text-slate-300 print:text-black">Nama Peserta / KS:</span>
                  <input
                    type="text"
                    value={metadata.namaPeserta}
                    onChange={(e) => setMetadata({ ...metadata, namaPeserta: e.target.value })}
                    className="flex-1 font-semibold bg-transparent border-b border-dotted border-slate-400 outline-none text-slate-900 dark:text-white print:hidden"
                  />
                  <span className="hidden print:inline font-semibold text-black">
                    {metadata.namaPeserta || "-"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold w-36 shrink-0 text-slate-700 dark:text-slate-300 print:text-black">Satuan Pendidikan:</span>
                  <input
                    type="text"
                    value={metadata.namaSekolah}
                    onChange={(e) => setMetadata({ ...metadata, namaSekolah: e.target.value })}
                    className="flex-1 font-semibold bg-transparent border-b border-dotted border-slate-400 outline-none text-slate-900 dark:text-white print:hidden"
                  />
                  <span className="hidden print:inline font-semibold text-black">
                    {metadata.namaSekolah || "-"}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold w-28 shrink-0 text-slate-700 dark:text-slate-300 print:text-black">Kabupaten/Kota:</span>
                  <input
                    type="text"
                    value={metadata.kabupaten}
                    onChange={(e) => setMetadata({ ...metadata, kabupaten: e.target.value })}
                    className="flex-1 font-semibold bg-transparent border-b border-dotted border-slate-400 outline-none text-slate-900 dark:text-white print:hidden"
                  />
                  <span className="hidden print:inline font-semibold text-black">
                    {metadata.kabupaten || "-"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold w-28 shrink-0 text-slate-700 dark:text-slate-300 print:text-black">Fase:</span>
                  <input
                    type="text"
                    value={metadata.fase}
                    onChange={(e) => setMetadata({ ...metadata, fase: e.target.value })}
                    className="flex-1 font-semibold bg-transparent border-b border-dotted border-slate-400 outline-none text-slate-900 dark:text-white print:hidden"
                  />
                  <span className="hidden print:inline font-semibold text-black">
                    {metadata.fase || "-"}
                  </span>
                </div>
              </div>
            </div>

            {/* Petunjuk Pengisian */}
            <div className="p-3.5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900/40 text-xs space-y-1 print:hidden">
              <strong className="text-indigo-950 dark:text-indigo-200 font-bold block mb-1">
                📌 Petunjuk Pengisian LK 07:
              </strong>
              <ol className="list-decimal list-inside space-y-0.5 text-slate-600 dark:text-slate-300">
                <li>Telaah kembali rumusan visi, misi, dan tujuan satuan pendidikan berdasarkan masukan warga satuan pendidikan.</li>
                <li>Lakukan penyempurnaan rumusan visi, misi, dan tujuan satuan pendidikan agar selaras dengan Pembelajaran Mendalam.</li>
                <li>Identifikasi program dan kegiatan yang mendukung pencapaian visi, misi, dan tujuan satuan pendidikan.</li>
                <li>Petakan keterkaitan program dan kegiatan dengan visi, misi, dan tujuan satuan pendidikan.</li>
                <li>Susun rencana integrasi ke dalam dokumen RKS dan RKAS.</li>
              </ol>
            </div>

            {/* ======================================================== */}
            {/* BAGIAN 1: REVIEW DAN FINALISASI VISI MISI TUJUAN         */}
            {/* ======================================================== */}
            <div className="space-y-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider print:text-black">
                Bagian 1. Review dan Finalisasi Visi, Misi, dan Tujuan Satuan Pendidikan
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-slate-300 dark:border-slate-700 print:border-black">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 print:bg-gray-100 print:text-black">
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[12%]">
                        Komponen
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[22%]">
                        Rumusan Sebelumnya
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[22%]">
                        Masukan Warga Satuan Pendidikan
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[22%]">
                        Perbaikan
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[22%]">
                        Rumusan Final
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {bagian1.map((item, idx) => (
                      <tr key={idx} className="align-top hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-3 font-black text-slate-900 dark:text-white print:text-black">
                          {item.komponen}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.rumusanSebelumnya}
                            onChange={(e) => {
                              const updated = [...bagian1];
                              updated[idx].rumusanSebelumnya = e.target.value;
                              setBagian1(updated);
                            }}
                            placeholder="Rumusan sebelumnya..."
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.rumusanSebelumnya || "-"}
                          </div>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.masukanWarga}
                            onChange={(e) => {
                              const updated = [...bagian1];
                              updated[idx].masukanWarga = e.target.value;
                              setBagian1(updated);
                            }}
                            placeholder="Masukan warga sekolah..."
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.masukanWarga || "-"}
                          </div>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.perbaikan}
                            onChange={(e) => {
                              const updated = [...bagian1];
                              updated[idx].perbaikan = e.target.value;
                              setBagian1(updated);
                            }}
                            placeholder="Poin perbaikan..."
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.perbaikan || "-"}
                          </div>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black font-semibold text-indigo-900 dark:text-indigo-200">
                          <textarea
                            rows={3}
                            value={item.rumusanFinal}
                            onChange={(e) => {
                              const updated = [...bagian1];
                              updated[idx].rumusanFinal = e.target.value;
                              setBagian1(updated);
                            }}
                            placeholder="Rumusan final..."
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-semibold leading-relaxed text-xs">
                            {item.rumusanFinal || "-"}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ======================================================== */}
            {/* BAGIAN 2: IDENTIFIKASI PROGRAM DAN KEGIATAN              */}
            {/* ======================================================== */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider print:text-black">
                  Bagian 2. Identifikasi Program dan Kegiatan
                </h3>
                <button
                  type="button"
                  onClick={addBagian2Row}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline print:hidden flex items-center gap-1"
                >
                  <span>+ Tambah Program/Kegiatan</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-slate-300 dark:border-slate-700 print:border-black">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 print:bg-gray-100 print:text-black">
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[12%]">
                        Komponen
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[23%]">
                        Program Satuan Pendidikan
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[23%]">
                        Kegiatan
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[22%]">
                        Tujuan Kegiatan
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[20%]">
                        Kaitan dengan Pembelajaran Mendalam
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 p-2 text-center w-8 print:hidden"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {bagian2.map((item, idx) => (
                      <tr key={idx} className="align-top hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 font-bold text-slate-900 dark:text-white print:text-black">
                          <input
                            type="text"
                            value={item.komponen}
                            onChange={(e) => {
                              const updated = [...bagian2];
                              updated[idx].komponen = e.target.value;
                              setBagian2(updated);
                            }}
                            className="w-full font-bold bg-transparent outline-none print:hidden"
                          />
                          <span className="hidden print:inline font-bold text-black text-xs">
                            {item.komponen || "-"}
                          </span>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.program}
                            onChange={(e) => {
                              const updated = [...bagian2];
                              updated[idx].program = e.target.value;
                              setBagian2(updated);
                            }}
                            placeholder="Nama program..."
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.program || "-"}
                          </div>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.kegiatan}
                            onChange={(e) => {
                              const updated = [...bagian2];
                              updated[idx].kegiatan = e.target.value;
                              setBagian2(updated);
                            }}
                            placeholder="Uraian kegiatan..."
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.kegiatan || "-"}
                          </div>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.tujuanKegiatan}
                            onChange={(e) => {
                              const updated = [...bagian2];
                              updated[idx].tujuanKegiatan = e.target.value;
                              setBagian2(updated);
                            }}
                            placeholder="Tujuan kegiatan..."
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.tujuanKegiatan || "-"}
                          </div>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.kaitanPPB}
                            onChange={(e) => {
                              const updated = [...bagian2];
                              updated[idx].kaitanPPB = e.target.value;
                              setBagian2(updated);
                            }}
                            placeholder="Kaitan PPB..."
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.kaitanPPB || "-"}
                          </div>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => removeBagian2Row(idx)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                            title="Hapus baris ini"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ======================================================== */}
            {/* BAGIAN 3: INTEGRASI KE RKS DAN RKAS                      */}
            {/* ======================================================== */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider print:text-black">
                  Bagian 3. Integrasi ke RKS dan RKAS
                </h3>
                <button
                  type="button"
                  onClick={addBagian3Row}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline print:hidden flex items-center gap-1"
                >
                  <span>+ Tambah Rencana RKS/RKAS</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-slate-300 dark:border-slate-700 print:border-black">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 print:bg-gray-100 print:text-black">
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[22%]">
                        Program
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[23%]">
                        Kegiatan
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[23%]">
                        Indikator Keberhasilan
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-center font-bold w-[10%]">
                        Masuk RKS
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-center font-bold w-[10%]">
                        Masuk RKAS
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[12%]">
                        Keterangan
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 p-2 text-center w-8 print:hidden"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {bagian3.map((item, idx) => (
                      <tr key={idx} className="align-top hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.program}
                            onChange={(e) => {
                              const updated = [...bagian3];
                              updated[idx].program = e.target.value;
                              setBagian3(updated);
                            }}
                            placeholder="Nama program..."
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.program || "-"}
                          </div>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.kegiatan}
                            onChange={(e) => {
                              const updated = [...bagian3];
                              updated[idx].kegiatan = e.target.value;
                              setBagian3(updated);
                            }}
                            placeholder="Uraian kegiatan..."
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.kegiatan || "-"}
                          </div>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.indikatorKeberhasilan}
                            onChange={(e) => {
                              const updated = [...bagian3];
                              updated[idx].indikatorKeberhasilan = e.target.value;
                              setBagian3(updated);
                            }}
                            placeholder="Indikator ketercapaian..."
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.indikatorKeberhasilan || "-"}
                          </div>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-center text-slate-900 dark:text-white print:text-black">
                          <select
                            value={item.masukRKS}
                            onChange={(e) => {
                              const updated = [...bagian3];
                              updated[idx].masukRKS = e.target.value;
                              setBagian3(updated);
                            }}
                            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded p-1 text-xs font-bold print:hidden"
                          >
                            <option value="Ya">Ya</option>
                            <option value="Tidak">Tidak</option>
                          </select>
                          <span className="hidden print:inline font-bold text-black text-xs">
                            {item.masukRKS}
                          </span>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-center text-slate-900 dark:text-white print:text-black">
                          <select
                            value={item.masukRKAS}
                            onChange={(e) => {
                              const updated = [...bagian3];
                              updated[idx].masukRKAS = e.target.value;
                              setBagian3(updated);
                            }}
                            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded p-1 text-xs font-bold print:hidden"
                          >
                            <option value="Ya">Ya</option>
                            <option value="Tidak">Tidak</option>
                          </select>
                          <span className="hidden print:inline font-bold text-black text-xs">
                            {item.masukRKAS}
                          </span>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.keterangan}
                            onChange={(e) => {
                              const updated = [...bagian3];
                              updated[idx].keterangan = e.target.value;
                              setBagian3(updated);
                            }}
                            placeholder="Keterangan pendanaan / pos..."
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.keterangan || "-"}
                          </div>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => removeBagian3Row(idx)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                            title="Hapus baris ini"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ======================================================== */}
            {/* BAGIAN 4: PENENTUAN PRIORITAS PROGRAM                    */}
            {/* ======================================================== */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider print:text-black">
                  Bagian 4. Penentuan Prioritas Program
                </h3>
                <button
                  type="button"
                  onClick={addBagian4Row}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline print:hidden flex items-center gap-1"
                >
                  <span>+ Tambah Program Prioritas</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-slate-300 dark:border-slate-700 print:border-black">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 print:bg-gray-100 print:text-black">
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[30%]">
                        Program Prioritas
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[35%]">
                        Alasan Prioritas
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[35%]">
                        Dampak terhadap Visi, Misi, dan Tujuan Satuan Pendidikan
                      </th>
                      <th className="border border-slate-300 dark:border-slate-700 p-2 text-center w-8 print:hidden"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {bagian4.map((item, idx) => (
                      <tr key={idx} className="align-top hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black font-semibold">
                          <textarea
                            rows={3}
                            value={item.programPrioritas}
                            onChange={(e) => {
                              const updated = [...bagian4];
                              updated[idx].programPrioritas = e.target.value;
                              setBagian4(updated);
                            }}
                            placeholder="Nama program prioritas..."
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-semibold leading-relaxed text-xs">
                            {item.programPrioritas || "-"}
                          </div>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.alasanPrioritas}
                            onChange={(e) => {
                              const updated = [...bagian4];
                              updated[idx].alasanPrioritas = e.target.value;
                              setBagian4(updated);
                            }}
                            placeholder="Alasan pemilihan prioritas..."
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.alasanPrioritas || "-"}
                          </div>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                          <textarea
                            rows={3}
                            value={item.dampakVisiMisi}
                            onChange={(e) => {
                              const updated = [...bagian4];
                              updated[idx].dampakVisiMisi = e.target.value;
                              setBagian4(updated);
                            }}
                            placeholder="Dampak pencapaian visi misi..."
                            className="w-full bg-transparent outline-none resize-y print:hidden text-xs leading-relaxed"
                          />
                          <div className="hidden print:block whitespace-pre-line text-black font-normal leading-relaxed text-xs">
                            {item.dampakVisiMisi || "-"}
                          </div>
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 p-1 text-center print:hidden">
                          <button
                            type="button"
                            onClick={() => removeBagian4Row(idx)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                            title="Hapus baris ini"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ======================================================== */}
            {/* TANDA TANGAN DIGITAL KEPALA SEKOLAH                      */}
            {/* ======================================================== */}
            <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex justify-end text-xs print:pt-4 print:border-black">
              <div className="w-64 text-center space-y-2">
                <p className="text-slate-600 dark:text-slate-400 print:text-black">
                  {metadata.kabupaten}, {metadata.tanggalDokumen || "........................ 2026"}
                </p>
                <p className="font-bold text-slate-900 dark:text-white print:text-black">
                  Kepala {metadata.namaSekolah || "SMA Negeri 1 Sumberasih"},
                </p>

                <div className="h-20 flex items-center justify-center">
                  {headmasterSignatureUrl ? (
                    <img
                      src={headmasterSignatureUrl}
                      alt="Tanda Tangan Digital / Barcode Kepala Sekolah"
                      className="h-16 w-auto object-contain mx-auto"
                    />
                  ) : (
                    <div className="text-[10px] text-slate-400 italic">
                      [Tanda Tangan Digital]
                    </div>
                  )}
                </div>

                <div>
                  <p className="font-black underline text-slate-900 dark:text-white print:text-black">
                    {metadata.namaPeserta || "Muhlas Fauzi, S.Pd., M.Pd"}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 print:text-black">
                    NIP. {headmasterNip}
                  </p>
                </div>
              </div>
            </div>

          </div>

        </div>
      )}
    </div>
  );
}
