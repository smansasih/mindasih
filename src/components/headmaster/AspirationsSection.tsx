"use client";

import { useEffect, useState, useMemo } from "react";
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

type RawResponseItem = {
  respondentName: string;
  roleName: string;
  questionText: string;
  textResponse: string;
  scoreValue?: number | null;
  instrumentTitle: string;
  answeredAt?: string;
};

export default function AspirationsSection() {
  const { profile, isHeadmaster, isSuperAdmin, isAdmin } = useProfile();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<"input-data" | "lk05" | "print">("input-data");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSavedInDb, setIsSavedInDb] = useState(false);

  // Filter & search for Raw Responses Tab
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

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
    guru: RawResponseItem[];
    siswa: RawResponseItem[];
    orangTua: RawResponseItem[];
    komite: RawResponseItem[];
    tendik: RawResponseItem[];
  }>({
    guru: [],
    siswa: [],
    orangTua: [],
    komite: [],
    tendik: [],
  });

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

      const res = await fetch("/api/headmaster/aspirations", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await res.json();

      if (result.success && result.data) {
        const { savedLkData, isSaved, rawResponsesByGroup, headmasterSignatureUrl, headmasterNip } = result.data;

        setIsSavedInDb(Boolean(isSaved));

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

        if (isSaved) {
          setActiveTab("lk05");
        } else {
          setActiveTab("input-data");
        }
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

      setIsSavedInDb(true);
      setSaveSuccess(true);
      showToast("✓ Lembar Kerja LK 05 Pemetaan Aspirasi berhasil disimpan secara permanen!");
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: any) {
      console.error("Error saving LK 05:", err);
      showToast("❌ Gagal menyimpan data: " + (err.message || "Terjadi kesalahan."));
    } finally {
      setSaving(false);
    }
  };

  // Hitung jumlah total respon per kelompok
  const totalGuruResponses = rawResponses.guru?.length || 0;
  const totalSiswaResponses = rawResponses.siswa?.length || 0;
  const totalOrtuResponses = rawResponses.orangTua?.length || 0;
  const totalKomiteResponses = rawResponses.komite?.length || 0;
  const totalTendikResponses = rawResponses.tendik?.length || 0;
  const grandTotalResponses =
    totalGuruResponses + totalSiswaResponses + totalOrtuResponses + totalKomiteResponses + totalTendikResponses;

  // Flattened all raw responses for list view
  const allRawResponsesList = useMemo(() => {
    const list: RawResponseItem[] = [
      ...(rawResponses.guru || []),
      ...(rawResponses.siswa || []),
      ...(rawResponses.orangTua || []),
      ...(rawResponses.komite || []),
      ...(rawResponses.tendik || []),
    ];

    return list.filter((item) => {
      const matchRole =
        roleFilter === "ALL" ||
        (roleFilter === "GURU" && item.roleName.toLowerCase().includes("guru")) ||
        (roleFilter === "SISWA" && item.roleName.toLowerCase().includes("siswa")) ||
        (roleFilter === "KOMITE" && (item.roleName.toLowerCase().includes("komite") || item.roleName.toLowerCase().includes("masyarakat"))) ||
        (roleFilter === "TENDIK" && item.roleName.toLowerCase().includes("tendik")) ||
        (roleFilter === "ORANG_TUA" && item.roleName.toLowerCase().includes("orang"));

      const matchSearch =
        !searchQuery ||
        item.respondentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.textResponse.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.questionText.toLowerCase().includes(searchQuery.toLowerCase());

      return matchRole && matchSearch;
    });
  }, [rawResponses, roleFilter, searchQuery]);

  // Handle Dynamic Rows
  const updateBagian1Item = (index: number, field: keyof Bagian1Item, val: string) => {
    setBagian1((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: val };
      return next;
    });
  };

  const addBagian1Row = () => {
    setBagian1((prev) => [
      ...prev,
      {
        kelompok: "Guru",
        aspirasi: "",
        permasalahan: "",
        kaitanVisiMisi: "",
        catatan: "",
      },
    ]);
  };

  const removeBagian1Row = (index: number) => {
    setBagian1((prev) => prev.filter((_, i) => i !== index));
  };

  const updateBagian2Item = (index: number, field: keyof Bagian2Item, val: string) => {
    setBagian2((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: val };
      return next;
    });
  };

  const addBagian2Row = () => {
    setBagian2((prev) => [
      ...prev,
      {
        tema: "",
        uraian: "",
        sumber: "",
      },
    ]);
  };

  const removeBagian2Row = (index: number) => {
    setBagian2((prev) => prev.filter((_, i) => i !== index));
  };

  const updateBagian3Item = (index: number, field: keyof Bagian3Item, val: string) => {
    setBagian3((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: val };
      return next;
    });
  };

  const addBagian3Row = () => {
    setBagian3((prev) => [
      ...prev,
      {
        temuanUtama: "",
        implikasi: "",
      },
    ]);
  };

  const removeBagian3Row = (index: number) => {
    setBagian3((prev) => prev.filter((_, i) => i !== index));
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[360px] space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Memuat data pemetaan aspirasi warga sekolah...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 border border-slate-700 animate-in fade-in slide-in-from-bottom-5">
          <span className="text-emerald-400 text-lg">●</span>
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Sub-Header Actions & Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
              LK 05
            </span>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
              Pemetaan Aspirasi Warga Satuan Pendidikan
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Penjaringan masukan dari Guru, Siswa, Orang Tua, Komite, dan Tenaga Kependidikan untuk penyelarasan visi misi sekolah.
          </p>
        </div>

        {/* Sub Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveTab("input-data")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === "input-data"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
            }`}
          >
            <span>📥 Data Input Warga</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === "input-data"
                  ? "bg-white/20 text-white"
                  : "bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300"
              }`}
            >
              {grandTotalResponses}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("lk05")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === "lk05"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
            }`}
          >
            <span>📝 Formulir LK 05</span>
            {isSavedInDb && (
              <span className="w-2 h-2 rounded-full bg-emerald-400" title="Tersimpan di database"></span>
            )}
          </button>

          <button
            onClick={() => {
              setActiveTab("print");
              setDocumentPrintTitle("LK_05_Pemetaan_Aspirasi_Warga_Sekolah");
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === "print"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
            }`}
          >
            <span>🖨️ Cetak Dokumen</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: DATA INPUT DARI SELURUH WARGA SEKOLAH                              */}
      {/* ========================================================================= */}
      {activeTab === "input-data" && (
        <div className="space-y-6 print:hidden">
          {/* Summary Stats Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="glass-card p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Guru</div>
              <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
                {totalGuruResponses}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Respons masuk</div>
            </div>

            <div className="glass-card p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Siswa</div>
              <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
                {totalSiswaResponses}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Respons masuk</div>
            </div>

            <div className="glass-card p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Orang Tua</div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {totalOrtuResponses}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Respons masuk</div>
            </div>

            <div className="glass-card p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Komite / Tokoh</div>
              <div className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1">
                {totalKomiteResponses}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Respons masuk</div>
            </div>

            <div className="glass-card p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 col-span-2 sm:col-span-1">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tendik</div>
              <div className="text-2xl font-black text-cyan-600 dark:text-cyan-400 mt-1">
                {totalTendikResponses}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Respons masuk</div>
            </div>
          </div>

          {/* Info Banner when Responses are 0 */}
          {grandTotalResponses === 0 ? (
            <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-2xl font-bold">
                📥
              </div>
              <div className="max-w-md mx-auto">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Belum Ada Data Input Aspirasi Masuk
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  Data kuesioner dari warga sekolah (Guru, Tendik, Siswa, Komite/Masyarakat) masih kosong (0 respon).
                  Setelah warga sekolah mengisi instrumen aspirasi, hasilnya akan muncul secara real-time di sini dan otomatis ditarik sebagai bahan analisis LK 05.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Filter and Search Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-400 mr-2">Filter Kelompok:</span>
                  {[
                    { key: "ALL", label: "Semua (" + grandTotalResponses + ")" },
                    { key: "GURU", label: "Guru (" + totalGuruResponses + ")" },
                    { key: "SISWA", label: "Siswa (" + totalSiswaResponses + ")" },
                    { key: "ORANG_TUA", label: "Orang Tua (" + totalOrtuResponses + ")" },
                    { key: "KOMITE", label: "Komite (" + totalKomiteResponses + ")" },
                    { key: "TENDIK", label: "Tendik (" + totalTendikResponses + ")" },
                  ].map((btn) => (
                    <button
                      key={btn.key}
                      onClick={() => setRoleFilter(btn.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                        roleFilter === btn.key
                          ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm"
                          : "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <input
                    type="text"
                    placeholder="Cari respon / nama / kata kunci..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full sm:w-64 pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="absolute left-2.5 top-2 text-slate-400 text-xs">🔍</span>
                </div>
              </div>

              {/* Response Feed List */}
              <div className="space-y-3">
                {allRawResponsesList.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-900">
                    Tidak ada respon yang cocok dengan filter atau pencarian Anda.
                  </div>
                ) : (
                  allRawResponsesList.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:border-indigo-200 dark:hover:border-indigo-900 transition space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-900 dark:text-white">
                            {item.respondentName}
                          </span>
                          <span className="px-2 py-0.5 text-[10px] font-extrabold rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                            {item.roleName}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {item.answeredAt
                            ? new Date(item.answeredAt).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "-"}
                        </span>
                      </div>

                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        ❓ {item.questionText}
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-800 dark:text-slate-200 leading-relaxed border border-slate-100 dark:border-slate-800">
                        {item.textResponse}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: FORMULIR LK 05 (PENGISIAN & PENYELARASAN ASPIRASI)                  */}
      {/* ========================================================================= */}
      {activeTab === "lk05" && (
        <div className="space-y-6 print:hidden">
          {/* Action Bar */}
          <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500">
              {isSavedInDb ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                  <span>✓</span> Dokumen LK 05 tersimpan di sistem
                </span>
              ) : (
                <span className="text-amber-600 dark:text-amber-400 font-medium">
                  ● Dokumen dalam mode draft (belum disimpan permanen)
                </span>
              )}
            </div>

            <button
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition shadow-lg shadow-indigo-600/20 flex items-center gap-2 disabled:opacity-50"
            >
              {saving ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <span>💾</span>
                  <span>Simpan Perubahan LK 05</span>
                </>
              )}
            </button>
          </div>

          {/* Metadata Card */}
          <div className="glass-card p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Identitas Dokumen LK 05
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Nama Kepala Sekolah / Peserta
                </label>
                <input
                  type="text"
                  value={metadata.namaPeserta}
                  onChange={(e) => setMetadata({ ...metadata, namaPeserta: e.target.value })}
                  placeholder="Nama Lengkap & Gelar"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Nama Satuan Pendidikan
                </label>
                <input
                  type="text"
                  value={metadata.namaSekolah}
                  onChange={(e) => setMetadata({ ...metadata, namaSekolah: e.target.value })}
                  placeholder="Contoh: SMAN 1 Kraksaan"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Kabupaten / Kota
                </label>
                <input
                  type="text"
                  value={metadata.kabupaten}
                  onChange={(e) => setMetadata({ ...metadata, kabupaten: e.target.value })}
                  placeholder="Contoh: Probolinggo"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* BAGIAN 1: PEMETAAN ASPIRASI BERDASARKAN KELOMPOK WARGA SEKOLAH */}
          <div className="glass-card p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Bagian 1: Pemetaan Aspirasi Berdasarkan Kelompok Warga Sekolah
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rangkuman aspirasi, permasalahan utama, serta relevansinya terhadap visi misi satuan pendidikan.
                </p>
              </div>
              <button
                onClick={addBagian1Row}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-indigo-600 dark:text-indigo-400 transition"
              >
                + Tambah Baris
              </button>
            </div>

            <div className="space-y-3">
              {bagian1.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  Belum ada baris data. Klik &quot;+ Tambah Baris&quot; untuk mengisi.
                </div>
              ) : (
                bagian1.map((row, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={row.kelompok}
                          onChange={(e) => updateBagian1Item(idx, "kelompok", e.target.value)}
                          placeholder="Kelompok (misal: Guru / Siswa / Orang Tua / Komite)"
                          className="font-bold text-xs px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        />
                      </div>
                      <button
                        onClick={() => removeBagian1Row(idx)}
                        className="text-xs text-red-500 hover:text-red-700 p-1"
                        title="Hapus baris"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Aspirasi / Harapan Warga:
                        </label>
                        <textarea
                          rows={2}
                          value={row.aspirasi}
                          onChange={(e) => updateBagian1Item(idx, "aspirasi", e.target.value)}
                          placeholder="Harapan dan kebutuhan yang disampaikan..."
                          className="w-full p-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Permasalahan / Kendala yang Dihadapi:
                        </label>
                        <textarea
                          rows={2}
                          value={row.permasalahan}
                          onChange={(e) => updateBagian1Item(idx, "permasalahan", e.target.value)}
                          placeholder="Tantangan nyata di lapangan..."
                          className="w-full p-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Kaitan dengan Visi, Misi, & Tujuan Satuan Pendidikan:
                        </label>
                        <textarea
                          rows={2}
                          value={row.kaitanVisiMisi}
                          onChange={(e) => updateBagian1Item(idx, "kaitanVisiMisi", e.target.value)}
                          placeholder="Bagaimana aspirasi ini sejalan dengan arah visi sekolah..."
                          className="w-full p-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                          Catatan / Rekomendasi Tindak Lanjut:
                        </label>
                        <textarea
                          rows={2}
                          value={row.catatan}
                          onChange={(e) => updateBagian1Item(idx, "catatan", e.target.value)}
                          placeholder="Langkah tindak lanjut kepala sekolah..."
                          className="w-full p-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* BAGIAN 2: PENGELOMPOKKAN TEMA ASPIRASI */}
          <div className="glass-card p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Bagian 2: Pengelompokan Tema Aspirasi
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sintesis aspirasi ke dalam tema-tema strategis (contoh: Kualitas Pembelajaran, Sarpras, Budaya Sekolah).
                </p>
              </div>
              <button
                onClick={addBagian2Row}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-indigo-600 dark:text-indigo-400 transition"
              >
                + Tambah Tema
              </button>
            </div>

            <div className="space-y-3">
              {bagian2.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  Belum ada tema. Klik &quot;+ Tambah Tema&quot; untuk menambahkan.
                </div>
              ) : (
                bagian2.map((row, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 grid grid-cols-1 sm:grid-cols-3 gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Tema Aspirasi:
                        </label>
                        <button
                          onClick={() => removeBagian2Row(idx)}
                          className="text-xs text-red-500 hover:text-red-700"
                        >
                          ✕
                        </button>
                      </div>
                      <input
                        type="text"
                        value={row.tema}
                        onChange={(e) => updateBagian2Item(idx, "tema", e.target.value)}
                        placeholder="Contoh: Pembelajaran Berdiferensiasi"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        Uraian Ringkas Aspirasi:
                      </label>
                      <textarea
                        rows={2}
                        value={row.uraian}
                        onChange={(e) => updateBagian2Item(idx, "uraian", e.target.value)}
                        placeholder="Deskripsi harapan & kebutuhan..."
                        className="w-full p-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        Sumber Aspirasi (Kelompok):
                      </label>
                      <input
                        type="text"
                        value={row.sumber}
                        onChange={(e) => updateBagian2Item(idx, "sumber", e.target.value)}
                        placeholder="Guru, Siswa, Komite, dll."
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* BAGIAN 3: ANALISIS KESELARASAN DENGAN VISI, MISI, & TUJUAN */}
          <div className="glass-card p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Bagian 3: Analisis Keselarasan dengan Visi, Misi, dan Tujuan
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Temuan utama dari aspirasi warga dan implikasinya terhadap arah pengembangan sekolah.
                </p>
              </div>
              <button
                onClick={addBagian3Row}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-indigo-600 dark:text-indigo-400 transition"
              >
                + Tambah Analisis
              </button>
            </div>

            <div className="space-y-3">
              {bagian3.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  Belum ada analisis. Klik &quot;+ Tambah Analisis&quot; untuk menambahkan.
                </div>
              ) : (
                bagian3.map((row, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 grid grid-cols-1 sm:grid-cols-2 gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                          Temuan Utama / Prioritas Kebutuhan:
                        </label>
                        <button
                          onClick={() => removeBagian3Row(idx)}
                          className="text-xs text-red-500 hover:text-red-700"
                        >
                          ✕
                        </button>
                      </div>
                      <textarea
                        rows={3}
                        value={row.temuanUtama}
                        onChange={(e) => updateBagian3Item(idx, "temuanUtama", e.target.value)}
                        placeholder="Fakta kebutuhan yang paling dominan..."
                        className="w-full p-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                        Implikasi terhadap Visi, Misi, dan Tujuan Sekolah:
                      </label>
                      <textarea
                        rows={3}
                        value={row.implikasi}
                        onChange={(e) => updateBagian3Item(idx, "implikasi", e.target.value)}
                        placeholder="Penyesuaian indikator visi atau program misi..."
                        className="w-full p-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* BAGIAN 4: KESIMPULAN DAN REFLEKSI KEPALA SEKOLAH */}
          <div className="glass-card p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Bagian 4: Kesimpulan dan Refleksi Kepala Sekolah
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  1. Apakah visi, misi, dan tujuan saat ini masih relevan dengan kebutuhan dan aspirasi warga sekolah? Jelaskan.
                </label>
                <textarea
                  rows={3}
                  value={bagian4.pertanyaan1}
                  onChange={(e) => setBagian4({ ...bagian4, pertanyaan1: e.target.value })}
                  placeholder="Uraikan evaluasi relevansi visi misi saat ini..."
                  className="w-full p-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  2. Aspek apa yang paling mendesak untuk disesuaikan atau diperkuat dalam dokumen perencanaan sekolah?
                </label>
                <textarea
                  rows={3}
                  value={bagian4.pertanyaan2}
                  onChange={(e) => setBagian4({ ...bagian4, pertanyaan2: e.target.value })}
                  placeholder="Tentukan prioritas penyesuaian..."
                  className="w-full p-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  3. Bagaimana strategi pelibatan warga satuan pendidikan dalam proses tindak lanjut penyelarasan visi, misi, dan tujuan?
                </label>
                <textarea
                  rows={3}
                  value={bagian4.pertanyaan3}
                  onChange={(e) => setBagian4({ ...bagian4, pertanyaan3: e.target.value })}
                  placeholder="Rencana forum komunikasi, lokakarya, atau sosialisasi..."
                  className="w-full p-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3 / PRINT VIEW: DOKUMEN CETAK RESMI LK 05                             */}
      {/* ========================================================================= */}
      <div className={activeTab === "print" ? "space-y-4" : "hidden print:block space-y-4"}>
        <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 print:hidden">
          <div className="text-xs text-slate-500">
            Format cetak resmi LK 05 sesuai standar instrumen penjaminan mutu satuan pendidikan.
          </div>
          <button
            onClick={() => {
              setDocumentPrintTitle("LK_05_Pemetaan_Aspirasi_Warga_Sekolah", metadata.namaPeserta || "Kepala_Sekolah");
              window.print();
            }}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition shadow-lg shadow-indigo-600/20 flex items-center gap-2"
          >
            <span>🖨️</span>
            <span>Cetak / Simpan PDF</span>
          </button>
        </div>

        {/* Printable Sheet */}
        <div className="bg-white text-black p-8 sm:p-12 rounded-2xl shadow-sm border border-slate-200 print:border-none print:shadow-none print:p-0 print:m-0 space-y-6 print:text-black print:bg-white">
            {/* Header */}
            <div className="text-center border-b-2 border-black pb-4 space-y-1">
              <h1 className="text-base sm:text-lg font-black tracking-tight uppercase">
                {metadata.nomorLK || "LK 05. Pemetaan Aspirasi Warga Satuan Pendidikan"}
              </h1>
              <h2 className="text-sm font-bold uppercase">{metadata.namaSekolah || "Satuan Pendidikan"}</h2>
              <p className="text-xs">Kabupaten {metadata.kabupaten || "Probolinggo"} - Provinsi Jawa Timur</p>
            </div>

            {/* Identitas Peserta */}
            <div className="grid grid-cols-2 gap-2 text-xs border-b border-black pb-3">
              <div>
                <span className="font-bold">Nama Peserta / KS:</span> {metadata.namaPeserta || "-"}
              </div>
              <div>
                <span className="font-bold">Satuan Pendidikan:</span> {metadata.namaSekolah || "-"}
              </div>
              <div>
                <span className="font-bold">Kabupaten/Kota:</span> {metadata.kabupaten || "-"}
              </div>
              <div>
                <span className="font-bold">Fase Implementasi:</span> {metadata.fase || "Implementasi"}
              </div>
            </div>

            {/* Tabel Bagian 1 */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase">
                1. Pemetaan Aspirasi Berdasarkan Kelompok Warga Sekolah
              </h3>
              <table className="w-full text-xs border-collapse border border-black">
                <thead>
                  <tr className="bg-slate-100 font-bold text-center">
                    <th className="border border-black p-2 w-8">No</th>
                    <th className="border border-black p-2 w-32">Kelompok</th>
                    <th className="border border-black p-2">Aspirasi / Harapan</th>
                    <th className="border border-black p-2">Permasalahan / Kendala</th>
                    <th className="border border-black p-2">Kaitan dg Visi-Misi</th>
                    <th className="border border-black p-2">Catatan Rekomendasi</th>
                  </tr>
                </thead>
                <tbody>
                  {bagian1.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="border border-black p-4 text-center italic text-slate-500">
                        Belum ada data pemetaan aspirasi.
                      </td>
                    </tr>
                  ) : (
                    bagian1.map((row, idx) => (
                      <tr key={idx} className="align-top">
                        <td className="border border-black p-2 text-center">{idx + 1}</td>
                        <td className="border border-black p-2 font-bold">{row.kelompok}</td>
                        <td className="border border-black p-2 whitespace-pre-line">{row.aspirasi || "-"}</td>
                        <td className="border border-black p-2 whitespace-pre-line">{row.permasalahan || "-"}</td>
                        <td className="border border-black p-2 whitespace-pre-line">{row.kaitanVisiMisi || "-"}</td>
                        <td className="border border-black p-2 whitespace-pre-line">{row.catatan || "-"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Tabel Bagian 2 */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase">2. Pengelompokan Tema Aspirasi</h3>
              <table className="w-full text-xs border-collapse border border-black">
                <thead>
                  <tr className="bg-slate-100 font-bold text-center">
                    <th className="border border-black p-2 w-8">No</th>
                    <th className="border border-black p-2 w-48">Tema Aspirasi</th>
                    <th className="border border-black p-2">Uraian Ringkas Aspirasi</th>
                    <th className="border border-black p-2 w-48">Sumber (Kelompok)</th>
                  </tr>
                </thead>
                <tbody>
                  {bagian2.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="border border-black p-4 text-center italic text-slate-500">
                        Belum ada data pengelompokan tema.
                      </td>
                    </tr>
                  ) : (
                    bagian2.map((row, idx) => (
                      <tr key={idx} className="align-top">
                        <td className="border border-black p-2 text-center">{idx + 1}</td>
                        <td className="border border-black p-2 font-bold">{row.tema}</td>
                        <td className="border border-black p-2 whitespace-pre-line">{row.uraian || "-"}</td>
                        <td className="border border-black p-2">{row.sumber || "-"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Tabel Bagian 3 */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase">
                3. Analisis Keselarasan dengan Visi, Misi, dan Tujuan
              </h3>
              <table className="w-full text-xs border-collapse border border-black">
                <thead>
                  <tr className="bg-slate-100 font-bold text-center">
                    <th className="border border-black p-2 w-8">No</th>
                    <th className="border border-black p-2">Temuan Utama / Prioritas Kebutuhan</th>
                    <th className="border border-black p-2">Implikasi terhadap Visi, Misi, dan Tujuan</th>
                  </tr>
                </thead>
                <tbody>
                  {bagian3.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="border border-black p-4 text-center italic text-slate-500">
                        Belum ada data analisis keselarasan.
                      </td>
                    </tr>
                  ) : (
                    bagian3.map((row, idx) => (
                      <tr key={idx} className="align-top">
                        <td className="border border-black p-2 text-center">{idx + 1}</td>
                        <td className="border border-black p-2 whitespace-pre-line">{row.temuanUtama || "-"}</td>
                        <td className="border border-black p-2 whitespace-pre-line">{row.implikasi || "-"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Bagian 4 */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase">4. Kesimpulan dan Refleksi Kepala Sekolah</h3>
              <div className="space-y-3 text-xs">
                <div className="border border-black p-3 space-y-1">
                  <div className="font-bold">
                    1. Relevansi Visi, Misi, dan Tujuan dengan Kebutuhan Warga Satuan Pendidikan:
                  </div>
                  <p className="whitespace-pre-line pl-3">{bagian4.pertanyaan1 || "-"}</p>
                </div>

                <div className="border border-black p-3 space-y-1">
                  <div className="font-bold">
                    2. Aspek yang Mendesak untuk Disesuaikan / Diperkuat dalam Perencanaan:
                  </div>
                  <p className="whitespace-pre-line pl-3">{bagian4.pertanyaan2 || "-"}</p>
                </div>

                <div className="border border-black p-3 space-y-1">
                  <div className="font-bold">
                    3. Strategi Pelibatan Warga Satuan Pendidikan dalam Proses Tindak Lanjut:
                  </div>
                  <p className="whitespace-pre-line pl-3">{bagian4.pertanyaan3 || "-"}</p>
                </div>
              </div>
            </div>

            {/* Tanda Tangan */}
            <div className="pt-8 flex justify-end text-xs">
              <div className="text-center w-64 space-y-2">
                <p>
                  {metadata.kabupaten || "Probolinggo"},{" "}
                  {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                </p>
                <p className="font-bold">Kepala {metadata.namaSekolah || "Satuan Pendidikan"}</p>
                <div className="h-20 flex items-center justify-center">
                  {headmasterSignatureUrl ? (
                    <img
                      src={headmasterSignatureUrl}
                      alt="Tanda Tangan Kepala Sekolah"
                      className="max-h-20 max-w-full object-contain"
                    />
                  ) : (
                    <div className="text-slate-300 italic text-[10px]">(Tanda tangan digital)</div>
                  )}
                </div>
                <div>
                  <p className="font-bold underline">{metadata.namaPeserta || profile?.full_name || "-"}</p>
                  <p className="text-[11px]">NIP. {headmasterNip || "-"}</p>
                </div>
              </div>
          </div>
        </div>
      </div>
    </div>
  );
}
