"use client";

import React, { useEffect, useState } from "react";
import { formatHeadmasterFormalName, setDocumentPrintTitle } from "@/lib/print-helpers";
import { TeacherAdminSupervisionRecord } from "@/types/teacher-administration-supervision";
import { getAdminHeadmasterSignature, generateDocumentSignatureQr } from "@/lib/documentSignature";

interface TeacherAdminSupervisionRecapPrintDocumentProps {
  records: TeacherAdminSupervisionRecord[];
  appConfig?: any;
  academicYear?: string;
  semester?: string;
  filterTeacherId?: string;
  headmasterSignature?: string | null;
}

export interface GroupedTeacherSupervision {
  teacher_id: string;
  teacher_name: string;
  teacher_nip: string;
  subject: string;
  class_name: string;
  administrasi?: TeacherAdminSupervisionRecord;
  atp?: TeacherAdminSupervisionRecord;
  pelaksanaan?: TeacherAdminSupervisionRecord;
  average_percentage: number;
  overall_predicate: "Sangat Baik" | "Baik" | "Cukup" | "Kurang";
  notes: string;
}

export function groupSupervisionByTeacher(
  records: TeacherAdminSupervisionRecord[]
): GroupedTeacherSupervision[] {
  const map = new Map<string, GroupedTeacherSupervision>();

  for (const r of records) {
    const key = r.teacher_id || r.teacher_name;
    if (!map.has(key)) {
      map.set(key, {
        teacher_id: r.teacher_id || key,
        teacher_name: r.teacher_name,
        teacher_nip: r.teacher_nip,
        subject: r.subject,
        class_name: r.class_name,
        average_percentage: 0,
        overall_predicate: "Kurang",
        notes: "",
      });
    }

    const item = map.get(key)!;
    if (r.instrument_type === "administrasi") item.administrasi = r;
    else if (r.instrument_type === "atp") item.atp = r;
    else if (r.instrument_type === "pelaksanaan") item.pelaksanaan = r;

    // Collect latest subject / class
    if (r.subject) item.subject = r.subject;
    if (r.class_name) item.class_name = r.class_name;
    if (r.teacher_nip) item.teacher_nip = r.teacher_nip;
  }

  const result = Array.from(map.values()).map((g) => {
    const scores: number[] = [];
    if (g.administrasi) scores.push(g.administrasi.percentage);
    if (g.atp) scores.push(g.atp.percentage);
    if (g.pelaksanaan) scores.push(g.pelaksanaan.percentage);

    const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    let pred: "Sangat Baik" | "Baik" | "Cukup" | "Kurang" = "Kurang";
    if (avg >= 91) pred = "Sangat Baik";
    else if (avg >= 81) pred = "Baik";
    else if (avg >= 71) pred = "Cukup";

    const allNotes = [
      g.administrasi?.follow_up,
      g.atp?.follow_up,
      g.pelaksanaan?.follow_up,
      g.administrasi?.general_notes,
    ]
      .filter(Boolean)
      .join("; ");

    return {
      ...g,
      average_percentage: avg,
      overall_predicate: pred,
      notes: allNotes || "Perlu dipertahankan dan ditingkatkan secara berkelanjutan.",
    };
  });

  result.sort((a, b) => a.teacher_name.localeCompare(b.teacher_name));
  return result;
}

export default function TeacherAdminSupervisionRecapPrintDocument({
  records,
  appConfig,
  academicYear = "2026/2027",
  semester = "Ganjil",
  filterTeacherId,
  headmasterSignature,
}: TeacherAdminSupervisionRecapPrintDocumentProps) {
  const [computedHeadmasterSignature, setComputedHeadmasterSignature] = useState<string | null>(headmasterSignature || null);

  const schoolName = appConfig?.school_name || "SMA NEGERI 1 SUMBERASIH";
  const schoolLogo = appConfig?.school_logo_url || appConfig?.app_logo_url || null;
  const schoolAddress =
    appConfig?.school_address ||
    "Jl. Raya Probolinggo - Surabaya KM. 08, Kec. Sumberasih, Kab. Probolinggo";
  const headmasterName = formatHeadmasterFormalName(
    appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd"
  );
  const headmasterNip = appConfig?.headmaster_nip || "19770214 201001 1 013";

  const allGrouped = groupSupervisionByTeacher(records);
  const groupedData = filterTeacherId && filterTeacherId !== "semua"
    ? allGrouped.filter((g) => g.teacher_id === filterTeacherId || g.teacher_name === filterTeacherId)
    : allGrouped;

  useEffect(() => {
    if (typeof document !== "undefined") {
      setDocumentPrintTitle("rekapitulasi_supervisi_administrasi_guru", academicYear.replace(/\//g, "-"));
    }
  }, [academicYear]);

  // Load / Compute Headmaster Signature & Barcode
  useEffect(() => {
    let isMounted = true;

    async function loadHeadmasterSig() {
      if (headmasterSignature) {
        if (isMounted) setComputedHeadmasterSignature(headmasterSignature);
      } else {
        const adminSig = await getAdminHeadmasterSignature(appConfig?.school_id);
        if (adminSig) {
          if (isMounted) setComputedHeadmasterSignature(adminSig);
        } else {
          try {
            const qr = await generateDocumentSignatureQr({
              docId: `rekap-tas-${records.length}`,
              docType: "supervisi_adm_rekap",
              documentTitle: "Rekapitulasi Supervisi Administrasi & Pembelajaran Guru",
              signerRole: "headmaster",
              signerName: headmasterName,
              signerNip: headmasterNip,
              headmasterName,
              headmasterNip,
              schoolName,
              signedDate: new Date(),
            });
            if (isMounted) setComputedHeadmasterSignature(qr);
          } catch (err) {
            console.warn("Failed to generate headmaster signature QR:", err);
          }
        }
      }
    }

    loadHeadmasterSig();

    return () => {
      isMounted = false;
    };
  }, [
    headmasterSignature,
    appConfig?.school_id,
    headmasterName,
    headmasterNip,
    schoolName,
    records.length,
  ]);

  // Overall statistics
  const totalTeachers = groupedData.length;
  const schoolAvg =
    totalTeachers > 0
      ? Math.round(groupedData.reduce((acc, curr) => acc + curr.average_percentage, 0) / totalTeachers)
      : 0;

  const sangatBaikCount = groupedData.filter((g) => g.overall_predicate === "Sangat Baik").length;
  const baikCount = groupedData.filter((g) => g.overall_predicate === "Baik").length;
  const cukupCount = groupedData.filter((g) => g.overall_predicate === "Cukup").length;
  const kurangCount = groupedData.filter((g) => g.overall_predicate === "Kurang").length;

  const dateNow = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div
      className="w-full max-w-[297mm] mx-auto bg-white text-black p-6 sm:p-10 leading-normal text-[11px] print:p-0 print:m-0 print:max-w-none print:shadow-none print:w-full font-serif"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      {/* Print isolation styles */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 15mm 12mm 15mm 12mm;
          }
          body {
            background: white !important;
            color: black !important;
            font-family: "Times New Roman", Times, serif !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print,
          nav,
          header,
          aside,
          button {
            display: none !important;
          }
        }
      `}</style>

      {/* KOP SURAT RESMI */}
      <div className="flex items-center justify-between border-b-[3px] border-black pb-2 mb-4">
        <div className="w-20 h-20 shrink-0 flex items-center justify-center">
          {schoolLogo ? (
            <img src={schoolLogo} alt="Logo" className="w-16 h-16 object-contain" />
          ) : (
            <div className="w-16 h-16 border border-black flex items-center justify-center text-[9px] font-bold text-center">
              LOGO SEKOLAH
            </div>
          )}
        </div>
        <div className="text-center flex-1 px-4 leading-tight">
          <p className="text-xs uppercase tracking-wider font-semibold">PEMERINTAH PROVINSI JAWA TIMUR</p>
          <p className="text-xs uppercase tracking-wider font-semibold">DINAS PENDIDIKAN</p>
          <p className="text-xs uppercase tracking-wider font-semibold">CABANG DINAS PENDIDIKAN WILAYAH PROBOLINGGO</p>
          <h1 className="text-base sm:text-lg font-black uppercase tracking-wide mt-0.5">{schoolName}</h1>
          <p className="text-[10px] text-gray-700 italic mt-0.5">{schoolAddress}</p>
        </div>
        <div className="w-20 shrink-0" />
      </div>

      {/* TITLE & HEADER */}
      <div className="text-center mb-5">
        <h2 className="text-sm sm:text-base font-bold uppercase tracking-wider underline">
          REKAPITULASI HASIL SUPERVISI ADMINISTRASI & PEMBELAJARAN GURU
        </h2>
        <p className="text-xs font-semibold mt-1">
          Tahun Pelajaran {academicYear} — Semester {semester}
        </p>
      </div>

      {/* RECAP TABLE */}
      <div className="overflow-x-auto mb-6">
        <table className="w-full border-collapse border border-black text-[10px] sm:text-[11px]">
          <thead>
            <tr className="bg-gray-100 text-center font-bold">
              <th className="border border-black p-1.5 w-8" rowSpan={2}>No</th>
              <th className="border border-black p-1.5 min-w-[140px]" rowSpan={2}>Nama Guru & NIP</th>
              <th className="border border-black p-1.5 min-w-[100px]" rowSpan={2}>Mata Pelajaran</th>
              <th className="border border-black p-1.5 w-14" rowSpan={2}>Kelas</th>
              <th className="border border-black p-1.5" colSpan={3}>Ketercapaian Hasil Supervisi</th>
              <th className="border border-black p-1.5 w-16" rowSpan={2}>Rata-rata (%)</th>
              <th className="border border-black p-1.5 w-20" rowSpan={2}>Predikat</th>
              <th className="border border-black p-1.5 min-w-[150px]" rowSpan={2}>Catatan & Tindak Lanjut</th>
            </tr>
            <tr className="bg-gray-100 text-center font-bold text-[9px] sm:text-[10px]">
              <th className="border border-black p-1 w-20">1. Adm Ajar</th>
              <th className="border border-black p-1 w-20">2. Telaah ATP</th>
              <th className="border border-black p-1 w-20">3. Pelaksanaan</th>
            </tr>
          </thead>
          <tbody>
            {groupedData.length === 0 ? (
              <tr>
                <td colSpan={10} className="border border-black p-4 text-center italic text-gray-500">
                  Belum ada data supervisi administrasi guru yang tersimpan.
                </td>
              </tr>
            ) : (
              groupedData.map((item, idx) => (
                <tr key={item.teacher_id} className="align-top hover:bg-gray-50">
                  <td className="border border-black p-1.5 text-center font-medium">{idx + 1}</td>
                  <td className="border border-black p-1.5">
                    <div className="font-bold">{item.teacher_name}</div>
                    <div className="text-[9px] text-gray-600">
                      {item.teacher_nip && item.teacher_nip !== "-" ? `NIP. ${item.teacher_nip}` : "NIP. -"}
                    </div>
                  </td>
                  <td className="border border-black p-1.5">{item.subject || "-"}</td>
                  <td className="border border-black p-1.5 text-center font-semibold">{item.class_name || "-"}</td>
                  <td className="border border-black p-1.5 text-center font-semibold">
                    {item.administrasi ? (
                      <span>
                        {item.administrasi.percentage}%
                        <span className="block text-[8px] text-gray-500 font-normal">
                          ({item.administrasi.total_score}/{item.administrasi.max_score})
                        </span>
                      </span>
                    ) : (
                      <span className="text-gray-400 italic text-[9px]">Belum</span>
                    )}
                  </td>
                  <td className="border border-black p-1.5 text-center font-semibold">
                    {item.atp ? (
                      <span>
                        {item.atp.percentage}%
                        <span className="block text-[8px] text-gray-500 font-normal">
                          ({item.atp.total_score}/{item.atp.max_score})
                        </span>
                      </span>
                    ) : (
                      <span className="text-gray-400 italic text-[9px]">Belum</span>
                    )}
                  </td>
                  <td className="border border-black p-1.5 text-center font-semibold">
                    {item.pelaksanaan ? (
                      <span>
                        {item.pelaksanaan.percentage}%
                        <span className="block text-[8px] text-gray-500 font-normal">
                          ({item.pelaksanaan.total_score}/{item.pelaksanaan.max_score})
                        </span>
                      </span>
                    ) : (
                      <span className="text-gray-400 italic text-[9px]">Belum</span>
                    )}
                  </td>
                  <td className="border border-black p-1.5 text-center font-bold text-sm bg-gray-50">
                    {item.average_percentage}%
                  </td>
                  <td className="border border-black p-1.5 text-center font-bold">
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded text-[9px] ${
                        item.overall_predicate === "Sangat Baik"
                          ? "bg-emerald-100 text-emerald-800"
                          : item.overall_predicate === "Baik"
                          ? "bg-blue-100 text-blue-800"
                          : item.overall_predicate === "Cukup"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {item.overall_predicate}
                    </span>
                  </td>
                  <td className="border border-black p-1.5 text-[9px] leading-relaxed">
                    {item.notes}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* STATISTIK RINGKASAN */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8 border border-black p-3 bg-gray-50 text-[10px]">
        <div>
          <span className="font-semibold block text-gray-600">Total Guru Disupervisi:</span>
          <span className="text-sm font-bold">{totalTeachers} Guru</span>
        </div>
        <div>
          <span className="font-semibold block text-gray-600">Rata-rata Ketercapaian:</span>
          <span className="text-sm font-bold">{schoolAvg}%</span>
        </div>
        <div>
          <span className="font-semibold block text-gray-600">Kategori Predikat:</span>
          <span className="font-bold">
            {schoolAvg >= 91 ? "Sangat Baik" : schoolAvg >= 81 ? "Baik" : schoolAvg >= 71 ? "Cukup" : "Kurang"}
          </span>
        </div>
        <div>
          <span className="font-semibold block text-gray-600">Sebaran Predikat:</span>
          <span className="text-[9px]">
            SB: {sangatBaikCount} | B: {baikCount} | C: {cukupCount} | K: {kurangCount}
          </span>
        </div>
      </div>

      {/* TANDA TANGAN */}
      <div className="flex justify-end break-inside-avoid">
        <div className="text-center min-w-[240px]">
          <p className="mb-1">Sumberasih, {dateNow}</p>
          <p className="font-bold">Kepala Sekolah,</p>
          <div className="h-20 flex items-center justify-center my-1">
            {computedHeadmasterSignature ? (
              <img
                src={computedHeadmasterSignature}
                alt="Tanda Tangan / Barcode Kepala Sekolah"
                className="max-h-20 max-w-full object-contain mx-auto"
              />
            ) : (
              <div className="h-20"></div>
            )}
          </div>
          <p className="font-bold underline">{headmasterName}</p>
          <p className="text-[10px]">NIP. {headmasterNip}</p>
        </div>
      </div>
    </div>
  );
}
