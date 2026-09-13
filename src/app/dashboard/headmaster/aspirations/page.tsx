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
  kelompok: string;
  aspirasi: string;
  permasalahan: string;
  kaitanVisiMisi: string;
  catatan: string;
};

type Bagian2Item = {
  tema: string;
  uraian: string;
  sumber: string;
};

type Bagian3Item = {
  temuanUtama: string;
  implikasi: string;
};

type Bagian4State = {
  pertanyaan1: string;
  pertanyaan2: string;
  pertanyaan3: string;
};

export default function HeadmasterAspirationsPage() {
  const { profile, isHeadmaster, isSuperAdmin, isAdmin } = useProfile();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showRawResponses, setShowRawResponses] = useState(false);

  // LK 05 State
  const [metadata, setMetadata] = useState<MetadataLK>({
    nomorLK: "LK 05. Pemetaan Aspirasi Warga Satuan Pendidikan",
    namaPeserta: "",
    namaSekolah: "",
    kabupaten: "Probolinggo",
    fase: "Implementasi",
    tanggalDokumen: "",
  });

  const [bagian1, setBagian1] = useState<Bagian1Item[]>([]);
  const [bagian2, setBagian2] = useState<Bagian2Item[]>([]);
  const [bagian3, setBagian3] = useState<Bagian3Item[]>([]);
  const [bagian4, setBagian4] = useState<Bagian4State>({
    pertanyaan1: "",
    pertanyaan2: "",
    pertanyaan3: "",
  });

  // Raw responses from incoming surveys
  const [rawResponses, setRawResponses] = useState<{
    guru: any[];
    siswa: any[];
    orangTua: any[];
    komite: any[];
    tendik: any[];
  }>({
    guru: [],
    siswa: [],
    orangTua: [],
    komite: [],
    tendik: [],
  });

  const [headmasterSignatureUrl, setHeadmasterSignatureUrl] = useState<string | null>(null);
  const [headmasterNip, setHeadmasterNip] = useState<string>("-");

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (!token) return;

      const res = await fetch("/api/headmaster/aspirations", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await res.json();

      if (result.success && result.data) {
        const { savedLkData, rawResponsesByGroup, headmasterSignatureUrl, headmasterNip } = result.data;

        if (savedLkData) {
          setMetadata(savedLkData.metadata || {});
          setBagian1(savedLkData.bagian1 || []);
          setBagian2(savedLkData.bagian2 || []);
          setBagian3(savedLkData.bagian3 || []);
          setBagian4(savedLkData.bagian4 || { pertanyaan1: "", pertanyaan2: "", pertanyaan3: "" });
        }

        if (rawResponsesByGroup) {
          setRawResponses(rawResponsesByGroup);
        }

        setHeadmasterSignatureUrl(headmasterSignatureUrl);
        setHeadmasterNip(headmasterNip || "-");
      }
    } catch (err) {
      console.error("Gagal memuat LK 05 Aspirasi:", err);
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
    setSaveSuccess(false);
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

      const res = await fetch("/api/headmaster/aspirations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (!result.success) {
        throw new Error(result.message || "Gagal menyimpan.");
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: any) {
      alert("Gagal menyimpan data: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    setDocumentPrintTitle(`LK05_Pemetaan_Aspirasi_${metadata.namaSekolah || "Sekolah"}`, metadata.namaPeserta || "Kepala_Sekolah");
    window.print();
  };

  // Helper to add rows
  const addBagian1Row = () => {
    setBagian1([
      ...bagian1,
      {
        kelompok: "Kelompok Warga Baru",
        aspirasi: "",
        permasalahan: "",
        kaitanVisiMisi: "",
        catatan: "",
      },
    ]);
  };

  const removeBagian1Row = (index: number) => {
    if (bagian1.length <= 1) return;
    setBagian1(bagian1.filter((_, i) => i !== index));
  };

  const addBagian2Row = () => {
    setBagian2([
      ...bagian2,
      {
        tema: "Tema Baru",
        uraian: "",
        sumber: "Warga Satuan Pendidikan",
      },
    ]);
  };

  const removeBagian2Row = (index: number) => {
    if (bagian2.length <= 1) return;
    setBagian2(bagian2.filter((_, i) => i !== index));
  };

  const addBagian3Row = () => {
    setBagian3([
      ...bagian3,
      {
        temuanUtama: "",
        implikasi: "",
      },
    ]);
  };

  const removeBagian3Row = (index: number) => {
    if (bagian3.length <= 1) return;
    setBagian3(bagian3.filter((_, i) => i !== index));
  };

  const totalRawCount =
    rawResponses.guru.length +
    rawResponses.siswa.length +
    rawResponses.orangTua.length +
    rawResponses.komite.length +
    rawResponses.tendik.length;

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-300">
      
      {/* Action Bar / Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-xs border border-indigo-200 dark:border-indigo-800">
              Modul Supervisi & Aspirasi
            </span>
            <span className="text-xs text-slate-400">Fase Implementasi</span>
          </div>
          <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1">
            LK 05. Pemetaan Aspirasi Warga Satuan Pendidikan
          </h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowRawResponses(!showRawResponses)}
            className="px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition hover:bg-indigo-100 flex items-center gap-1.5"
          >
            <span>📥</span>
            <span>Respon Masuk ({totalRawCount})</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center gap-1.5 border border-slate-300 dark:border-slate-700"
          >
            <span>🖨️</span>
            <span>Cetak LK 05 (PDF)</span>
          </button>

          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-md shadow-indigo-600/20 disabled:opacity-50 flex items-center gap-1.5"
          >
            {saving ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <span>💾</span>
                <span>Simpan LK 05</span>
              </>
            )}
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold animate-in fade-in flex items-center justify-between print:hidden">
          <span>✓ Data LK 05 Pemetaan Aspirasi berhasil disimpan secara permanen ke sistem.</span>
        </div>
      )}

      {/* Raw Incoming Responses Drawer (Expandable) */}
      {showRawResponses && (
        <div className="p-4 sm:p-5 rounded-2xl bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/50 space-y-4 print:hidden animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>📥</span>
                <span>Data Jawaban & Isian Masuk dari Warga Sekolah</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tanggapan langsung dari instrumen kuesioner yang diisi oleh Guru, Siswa, Orang Tua, Komite/Masyarakat, dan Tendik.
              </p>
            </div>
            <button
              onClick={() => setShowRawResponses(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
            >
              ✕ Tutup
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Guru</div>
              <div className="text-lg font-black text-indigo-600">{rawResponses.guru.length}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Peserta Didik</div>
              <div className="text-lg font-black text-sky-600">{rawResponses.siswa.length}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Orang Tua</div>
              <div className="text-lg font-black text-rose-600">{rawResponses.orangTua.length}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Komite / Masy.</div>
              <div className="text-lg font-black text-purple-600">{rawResponses.komite.length}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Tendik</div>
              <div className="text-lg font-black text-amber-600">{rawResponses.tendik.length}</div>
            </div>
          </div>

          {totalRawCount === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400 bg-white dark:bg-slate-900 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
              Belum ada data pengisian baru dari instrumen kuesioner warga sekolah.
            </div>
          ) : (
            <div className="max-h-60 overflow-y-auto space-y-2 p-1 custom-scrollbar">
              {[
                ...rawResponses.guru,
                ...rawResponses.siswa,
                ...rawResponses.orangTua,
                ...rawResponses.komite,
                ...rawResponses.tendik,
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {item.respondentName} <span className="text-slate-400 font-normal">({item.roleName})</span>
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {item.answeredAt ? new Date(item.answeredAt).toLocaleString("id-ID") : "-"}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 font-medium">
                    {item.questionText}
                  </p>
                  {item.textResponse ? (
                    <div className="p-2 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 italic">
                      "{item.textResponse}"
                    </div>
                  ) : (
                    <span className="inline-block px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600">
                      Pilihan Skor: {item.scoreValue}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* LEMBAR KERJA (LK 05) - FORM & PRINT LAYOUT              */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8 print:p-0 print:border-none print:shadow-none print:bg-white print:text-black">
        
        {/* Document Header */}
        <div className="border-b-2 border-slate-900 dark:border-slate-100 pb-4 text-center space-y-1.5 print:border-black">
          <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white uppercase print:text-black">
            {metadata.nomorLK}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium print:text-gray-700">
            Penyelarasan Visi, Misi, dan Tujuan Satuan Pendidikan Berdasarkan Aspirasi Warga Sekolah
          </p>
        </div>

        {/* Metadata Section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-950/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 print:bg-transparent print:border print:border-black print:p-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="font-bold w-36 shrink-0 text-slate-700 dark:text-slate-300 print:text-black">Nama Peserta / KS:</span>
              <input
                type="text"
                value={metadata.namaPeserta}
                onChange={(e) => setMetadata({ ...metadata, namaPeserta: e.target.value })}
                className="flex-1 font-semibold bg-transparent border-b border-dotted border-slate-400 outline-none text-slate-900 dark:text-white print:text-black"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold w-36 shrink-0 text-slate-700 dark:text-slate-300 print:text-black">Satuan Pendidikan:</span>
              <input
                type="text"
                value={metadata.namaSekolah}
                onChange={(e) => setMetadata({ ...metadata, namaSekolah: e.target.value })}
                className="flex-1 font-semibold bg-transparent border-b border-dotted border-slate-400 outline-none text-slate-900 dark:text-white print:text-black"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="font-bold w-28 shrink-0 text-slate-700 dark:text-slate-300 print:text-black">Kabupaten/Kota:</span>
              <input
                type="text"
                value={metadata.kabupaten}
                onChange={(e) => setMetadata({ ...metadata, kabupaten: e.target.value })}
                className="flex-1 font-semibold bg-transparent border-b border-dotted border-slate-400 outline-none text-slate-900 dark:text-white print:text-black"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold w-28 shrink-0 text-slate-700 dark:text-slate-300 print:text-black">Fase:</span>
              <input
                type="text"
                value={metadata.fase}
                onChange={(e) => setMetadata({ ...metadata, fase: e.target.value })}
                className="flex-1 font-semibold bg-transparent border-b border-dotted border-slate-400 outline-none text-slate-900 dark:text-white print:text-black"
              />
            </div>
          </div>
        </div>

        {/* Petunjuk Pengisian */}
        <div className="p-3.5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900/40 text-xs space-y-1 print:hidden">
          <strong className="text-indigo-950 dark:text-indigo-200 font-bold block mb-1">
            📌 Petunjuk Pengisian LK 05:
          </strong>
          <ol className="list-decimal list-inside space-y-0.5 text-slate-600 dark:text-slate-300">
            <li>Laksanakan kegiatan penjaringan aspirasi warga satuan pendidikan melalui forum diskusi, dialog, atau kuesioner digital MINDASIH.</li>
            <li>Catat aspirasi yang disampaikan oleh setiap kelompok warga satuan pendidikan (Guru, Siswa, Orang Tua, Komite, Tendik).</li>
            <li>Identifikasi keterkaitan aspirasi dengan pengembangan visi, misi, dan tujuan satuan pendidikan.</li>
            <li>Kelompokkan aspirasi berdasarkan tema atau fokus pengembangan sekolah.</li>
            <li>Susun ringkasan hasil aspirasi sebagai bahan penyelarasan visi, misi, dan tujuan satuan pendidikan.</li>
          </ol>
        </div>

        {/* ======================================================== */}
        {/* BAGIAN 1: PEMETAAN ASPIRASI WARGA SATUAN PENDIDIKAN     */}
        {/* ======================================================== */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider print:text-black">
              Bagian 1. Pemetaan Aspirasi Warga Satuan Pendidikan
            </h3>
            <button
              type="button"
              onClick={addBagian1Row}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline print:hidden flex items-center gap-1"
            >
              <span>+ Tambah Baris Kelompok</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse border border-slate-300 dark:border-slate-700 print:border-black">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 print:bg-gray-100 print:text-black">
                  <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[18%]">
                    Kelompok Warga Satuan Pendidikan
                  </th>
                  <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[23%]">
                    Aspirasi / Harapan
                  </th>
                  <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[20%]">
                    Permasalahan yang Disampaikan
                  </th>
                  <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[22%]">
                    Kaitan dengan Visi, Misi, dan Tujuan
                  </th>
                  <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[17%]">
                    Catatan
                  </th>
                  <th className="border border-slate-300 dark:border-slate-700 p-2 text-center w-8 print:hidden"></th>
                </tr>
              </thead>
              <tbody>
                {bagian1.map((item, idx) => (
                  <tr key={idx} className="align-top hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 font-bold text-slate-900 dark:text-white print:text-black">
                      <input
                        type="text"
                        value={item.kelompok}
                        onChange={(e) => {
                          const updated = [...bagian1];
                          updated[idx].kelompok = e.target.value;
                          setBagian1(updated);
                        }}
                        className="w-full font-bold bg-transparent outline-none border-b border-transparent focus:border-indigo-500 print:border-none"
                      />
                    </td>
                    <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                      <textarea
                        rows={3}
                        value={item.aspirasi}
                        onChange={(e) => {
                          const updated = [...bagian1];
                          updated[idx].aspirasi = e.target.value;
                          setBagian1(updated);
                        }}
                        className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                      />
                    </td>
                    <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                      <textarea
                        rows={3}
                        value={item.permasalahan}
                        onChange={(e) => {
                          const updated = [...bagian1];
                          updated[idx].permasalahan = e.target.value;
                          setBagian1(updated);
                        }}
                        className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                      />
                    </td>
                    <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                      <textarea
                        rows={3}
                        value={item.kaitanVisiMisi}
                        onChange={(e) => {
                          const updated = [...bagian1];
                          updated[idx].kaitanVisiMisi = e.target.value;
                          setBagian1(updated);
                        }}
                        className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                      />
                    </td>
                    <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                      <textarea
                        rows={3}
                        value={item.catatan}
                        onChange={(e) => {
                          const updated = [...bagian1];
                          updated[idx].catatan = e.target.value;
                          setBagian1(updated);
                        }}
                        className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                      />
                    </td>
                    <td className="border border-slate-300 dark:border-slate-700 p-1 text-center print:hidden">
                      <button
                        type="button"
                        onClick={() => removeBagian1Row(idx)}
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
        {/* BAGIAN 2: PENGELOMPOKAN ASPIRASI                         */}
        {/* ======================================================== */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider print:text-black">
              Bagian 2. Pengelompokan Aspirasi
            </h3>
            <button
              type="button"
              onClick={addBagian2Row}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline print:hidden flex items-center gap-1"
            >
              <span>+ Tambah Tema Aspirasi</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse border border-slate-300 dark:border-slate-700 print:border-black">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 print:bg-gray-100 print:text-black">
                  <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[25%]">
                    Tema Aspirasi
                  </th>
                  <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[50%]">
                    Uraian Aspirasi
                  </th>
                  <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[25%]">
                    Sumber (Warga Satuan Pendidikan)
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
                        value={item.tema}
                        onChange={(e) => {
                          const updated = [...bagian2];
                          updated[idx].tema = e.target.value;
                          setBagian2(updated);
                        }}
                        className="w-full font-bold bg-transparent outline-none border-b border-transparent focus:border-indigo-500 print:border-none"
                      />
                    </td>
                    <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                      <textarea
                        rows={2}
                        value={item.uraian}
                        onChange={(e) => {
                          const updated = [...bagian2];
                          updated[idx].uraian = e.target.value;
                          setBagian2(updated);
                        }}
                        className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                      />
                    </td>
                    <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                      <input
                        type="text"
                        value={item.sumber}
                        onChange={(e) => {
                          const updated = [...bagian2];
                          updated[idx].sumber = e.target.value;
                          setBagian2(updated);
                        }}
                        className="w-full bg-transparent outline-none text-xs"
                      />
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
        {/* BAGIAN 3: RINGKASAN HASIL ASPIRASI                       */}
        {/* ======================================================== */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider print:text-black">
              Bagian 3. Ringkasan Hasil Aspirasi
            </h3>
            <button
              type="button"
              onClick={addBagian3Row}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline print:hidden flex items-center gap-1"
            >
              <span>+ Tambah Temuan Utama</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse border border-slate-300 dark:border-slate-700 print:border-black">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 print:bg-gray-100 print:text-black">
                  <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[50%]">
                    Temuan Utama
                  </th>
                  <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[50%]">
                    Implikasi terhadap visi, misi, dan tujuan satuan pendidikan
                  </th>
                  <th className="border border-slate-300 dark:border-slate-700 p-2 text-center w-8 print:hidden"></th>
                </tr>
              </thead>
              <tbody>
                {bagian3.map((item, idx) => (
                  <tr key={idx} className="align-top hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                      <textarea
                        rows={2}
                        value={item.temuanUtama}
                        onChange={(e) => {
                          const updated = [...bagian3];
                          updated[idx].temuanUtama = e.target.value;
                          setBagian3(updated);
                        }}
                        className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                      />
                    </td>
                    <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2 text-slate-800 dark:text-slate-200 print:text-black">
                      <textarea
                        rows={2}
                        value={item.implikasi}
                        onChange={(e) => {
                          const updated = [...bagian3];
                          updated[idx].implikasi = e.target.value;
                          setBagian3(updated);
                        }}
                        className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                      />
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
        {/* BAGIAN 4: REFLEKSI PESERTA (KEPALA SEKOLAH)              */}
        {/* ======================================================== */}
        <div className="space-y-3">
          <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider print:text-black">
            Bagian 4. Refleksi Peserta
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse border border-slate-300 dark:border-slate-700 print:border-black">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 print:bg-gray-100 print:text-black">
                  <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[40%]">
                    Pertanyaan Refleksi
                  </th>
                  <th className="border border-slate-300 dark:border-slate-700 print:border-black p-2.5 text-left font-bold w-[60%]">
                    Jawaban & Uraian Refleksi Kepala Sekolah
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="align-top">
                  <td className="border border-slate-300 dark:border-slate-700 print:border-black p-3 font-semibold text-slate-900 dark:text-white print:text-black">
                    Apa aspirasi yang paling banyak muncul?
                  </td>
                  <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2">
                    <textarea
                      rows={3}
                      value={bagian4.pertanyaan1}
                      onChange={(e) => setBagian4({ ...bagian4, pertanyaan1: e.target.value })}
                      placeholder="Tuliskan ulasan aspirasi dominan..."
                      className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                    />
                  </td>
                </tr>

                <tr className="align-top">
                  <td className="border border-slate-300 dark:border-slate-700 print:border-black p-3 font-semibold text-slate-900 dark:text-white print:text-black">
                    Aspirasi mana yang paling relevan untuk mendukung implementasi Pembelajaran Mendalam?
                  </td>
                  <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2">
                    <textarea
                      rows={3}
                      value={bagian4.pertanyaan2}
                      onChange={(e) => setBagian4({ ...bagian4, pertanyaan2: e.target.value })}
                      placeholder="Tuliskan relevansi aspirasi dengan implementasi Pembelajaran Mendalam..."
                      className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                    />
                  </td>
                </tr>

                <tr className="align-top">
                  <td className="border border-slate-300 dark:border-slate-700 print:border-black p-3 font-semibold text-slate-900 dark:text-white print:text-black">
                    Tantangan dalam menjaring aspirasi warga satuan pendidikan
                  </td>
                  <td className="border border-slate-300 dark:border-slate-700 print:border-black p-2">
                    <textarea
                      rows={3}
                      value={bagian4.pertanyaan3}
                      onChange={(e) => setBagian4({ ...bagian4, pertanyaan3: e.target.value })}
                      placeholder="Tuliskan kendala atau tantangan yang dihadapi saat penjaringan aspirasi..."
                      className="w-full bg-transparent outline-none resize-y print:resize-none text-xs leading-relaxed"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* ======================================================== */}
        {/* TANDA TANGAN & PENGESAHAN DOKUMEN                         */}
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
  );
}
