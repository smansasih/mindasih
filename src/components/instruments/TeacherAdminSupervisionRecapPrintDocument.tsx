"use client";

import React, { useEffect, useState } from "react";
import { formatHeadmasterFormalName, setDocumentPrintTitle } from "@/lib/print-helpers";
import { TeacherAdminSupervisionRecord } from "@/types/teacher-administration-supervision";
import { LessonPlanAnalysis } from "@/types/lesson-plan-analysis";
import { ClassroomObservation } from "@/types/classroom-observation";
import { getAdminHeadmasterSignature, generateDocumentSignatureQr } from "@/lib/documentSignature";
import {
  buildAcademicSupervisionMasterRecapData,
  AcademicSupervisionMasterRecapItem,
} from "@/types/academic-supervision-recap";

interface TeacherAdminSupervisionRecapPrintDocumentProps {
  records?: TeacherAdminSupervisionRecord[];
  appConfig?: any;
  academicYear?: string;
  semester?: string;
  filterTeacherId?: string;
  headmasterSignature?: string | null;
  lessonPlanAnalyses?: LessonPlanAnalysis[];
  classroomObservations?: ClassroomObservation[];
  endorsementDate?: string;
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
    if (g.administrasi) scores.push(Math.min(g.administrasi.percentage, 95));
    if (g.atp) scores.push(Math.min(g.atp.percentage, 95));
    if (g.pelaksanaan) scores.push(Math.min(g.pelaksanaan.percentage, 95));

    const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    let pred: "Sangat Baik" | "Baik" | "Cukup" | "Kurang" = "Kurang";
    if (avg >= 90) pred = "Sangat Baik";
    else if (avg >= 80) pred = "Baik";
    else if (avg >= 70) pred = "Cukup";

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
  records = [],
  appConfig,
  academicYear = "2026/2027",
  semester = "Ganjil",
  filterTeacherId,
  headmasterSignature,
  lessonPlanAnalyses,
  classroomObservations,
  endorsementDate = "28 Juli 2026",
}: TeacherAdminSupervisionRecapPrintDocumentProps) {
  const [computedHeadmasterSignature, setComputedHeadmasterSignature] = useState<string | null>(
    headmasterSignature || null
  );
  const [internalLpa, setInternalLpa] = useState<LessonPlanAnalysis[]>(lessonPlanAnalyses || []);
  const [internalObs, setInternalObs] = useState<ClassroomObservation[]>(classroomObservations || []);

  const schoolName = appConfig?.school_name || "SMA NEGERI 1 SUMBERASIH";
  const schoolLogo = appConfig?.school_logo_url || appConfig?.app_logo_url || null;
  const schoolAddress =
    appConfig?.school_address ||
    "Jl. Raya Probolinggo - Surabaya KM. 08, Kec. Sumberasih, Kab. Probolinggo";
  const headmasterName = formatHeadmasterFormalName(
    appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd"
  );
  const headmasterNip = appConfig?.headmaster_nip || "19770214 201001 1 013";

  // Fetch lesson plan analyses if not provided via props (skor telaah RPP/modul supervisi akademik)
  useEffect(() => {
    if (lessonPlanAnalyses && lessonPlanAnalyses.length > 0) {
      setInternalLpa(lessonPlanAnalyses);
    } else {
      fetch("/api/headmaster/lesson-plan-analysis")
        .then((r) => r.json())
        .then((res) => {
          if (res?.success && Array.isArray(res.data)) {
            setInternalLpa(res.data);
          }
        })
        .catch(() => {});
    }
  }, [lessonPlanAnalyses]);

  // Fetch classroom observations if not provided via props
  useEffect(() => {
    if (classroomObservations && classroomObservations.length > 0) {
      setInternalObs(classroomObservations);
    } else {
      fetch("/api/headmaster/classroom-observation")
        .then((r) => r.json())
        .then((res) => {
          if (res?.success && Array.isArray(res.data)) {
            setInternalObs(res.data);
          }
        })
        .catch(() => {});
    }
  }, [classroomObservations]);

  // Bangun dataset 10 kolom resmi (skala 1-100 murni, tanpa %, tanpa 100, ada evaluasi, telaah RPP akademik)
  const allItems: AcademicSupervisionMasterRecapItem[] = buildAcademicSupervisionMasterRecapData({
    teacherSupervisions: records,
    lessonPlanAnalyses: internalLpa,
    classroomObservations: internalObs,
  });

  const displayedItems =
    filterTeacherId && filterTeacherId !== "semua"
      ? allItems.filter(
          (it) =>
            it.teacher_id === filterTeacherId ||
            it.teacher_name === filterTeacherId ||
            it.teacher_name.toLowerCase().includes(filterTeacherId.toLowerCase())
        )
      : allItems;

  useEffect(() => {
    if (typeof document !== "undefined") {
      const targetSuffix =
        filterTeacherId && filterTeacherId !== "semua"
          ? displayedItems[0]?.teacher_name || "guru"
          : "keseluruhan_guru";
      setDocumentPrintTitle("rekapitulasi_hasil_supervisi_akademik", targetSuffix);
    }
  }, [filterTeacherId, displayedItems]);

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
              docId: `rekap-supervisi-akademik-${records.length || allItems.length}`,
              docType: "rekapitulasi_supervisi_akademik",
              documentTitle: "Rekapitulasi Hasil Supervisi Akademik",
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
  }, [headmasterSignature, appConfig?.school_id, headmasterName, headmasterNip, schoolName, records.length, allItems.length]);

  // Rata-rata keseluruhan sekolah (skala 1-100 murni, tanpa %)
  const totalCount = displayedItems.length;
  const avgAdministrasi =
    totalCount > 0 ? (displayedItems.reduce((a, b) => a + b.administrasi_score, 0) / totalCount).toFixed(1).replace(".", ",") : "0";
  const avgObservasi =
    totalCount > 0 ? (displayedItems.reduce((a, b) => a + b.observasi_score, 0) / totalCount).toFixed(1).replace(".", ",") : "0";
  const avgPerencanaan =
    totalCount > 0 ? (displayedItems.reduce((a, b) => a + b.perencanaan_score, 0) / totalCount).toFixed(1).replace(".", ",") : "0";
  const avgPelaksanaan =
    totalCount > 0 ? (displayedItems.reduce((a, b) => a + b.pelaksanaan_score, 0) / totalCount).toFixed(1).replace(".", ",") : "0";
  const avgEvaluasi =
    totalCount > 0 ? (displayedItems.reduce((a, b) => a + b.evaluasi_score, 0) / totalCount).toFixed(1).replace(".", ",") : "0";
  const avgOverall =
    totalCount > 0 ? (displayedItems.reduce((a, b) => a + b.average_score, 0) / totalCount).toFixed(1).replace(".", ",") : "0";

  return (
    <div
      className="w-full max-w-[297mm] mx-auto bg-white text-black p-4 sm:p-8 leading-normal text-[11px] print:p-0 print:m-0 print:max-w-none print:shadow-none print:w-full font-serif"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      {/* Print isolation styles */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 10mm 12mm 10mm 12mm;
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

      {/* JUDUL DOKUMEN & SUBTITLE */}
      <div className="text-center mb-4">
        <h2 className="text-base sm:text-lg font-bold uppercase tracking-wider">
          REKAPITULASI HASIL SUPERVISI AKADEMIK
        </h2>
        <p className="text-xs font-semibold mt-0.5">
          Semester {semester} Tahun Pelajaran {academicYear}
        </p>
      </div>

      {/* TABEL REKAPITULASI RESMI (10 Kolom: Tanpa Kelas, Tanpa Predikat, Lengkap dengan Evaluasi & Perencanaan) */}
      <div className="overflow-x-auto mb-6">
        <table className="w-full border-collapse border border-black text-[10px] sm:text-[11px]">
          <thead>
            {/* Header Baris 1: Kolom 1-3 rowspan 2, HASIL SUPERVISI AKADEMIK colspan 5, RATA-RATA & TINDAK LANJUT rowspan 2 */}
            <tr className="bg-gray-100 text-center font-bold">
              <th className="border border-black p-1.5 w-8" rowSpan={2}>
                NO
              </th>
              <th className="border border-black p-1.5 min-w-[150px] w-48 text-left pl-2" rowSpan={2}>
                NAMA &amp; NIP GURU
              </th>
              <th className="border border-black p-1.5 min-w-[105px] w-28" rowSpan={2}>
                MATA PELAJARAN
              </th>
              <th className="border border-black p-1.5 bg-gray-200" colSpan={5}>
                HASIL SUPERVISI AKADEMIK
              </th>
              <th className="border border-black p-1.5 w-16" rowSpan={2}>
                RATA-RATA
              </th>
              <th className="border border-black p-1.5 min-w-[170px] w-64 text-left pl-2" rowSpan={2}>
                RENCANA TINDAK LANJUT
              </th>
            </tr>
            {/* Header Baris 2: 5 Komponen di bawah HASIL SUPERVISI AKADEMIK */}
            <tr className="bg-gray-100 text-center font-bold text-[9.5px] sm:text-[10.5px]">
              <th className="border border-black p-1.5 w-20">ADMINISTRASI</th>
              <th className="border border-black p-1.5 w-24">OBSERVASI PEMBELAJARAN DI KELAS</th>
              <th className="border border-black p-1.5 w-20">PERENCANAAN</th>
              <th className="border border-black p-1.5 w-24">PELAKSANAAN PEMBELAJARAN</th>
              <th className="border border-black p-1.5 w-16">EVALUASI</th>
            </tr>
          </thead>
          <tbody>
            {displayedItems.length === 0 ? (
              <tr>
                <td colSpan={10} className="border border-black p-6 text-center text-gray-500 italic">
                  Belum ada data supervisi akademik yang tersedia.
                </td>
              </tr>
            ) : (
              displayedItems.map((item, index) => (
                <tr
                  key={item.teacher_id || index}
                  className={`border-b border-black hover:bg-slate-50 transition-colors break-inside-avoid ${
                    index % 2 === 1 ? "bg-slate-50/40" : "bg-white"
                  }`}
                >
                  <td className="border border-black p-1.5 text-center font-medium align-middle">
                    {index + 1}
                  </td>
                  <td className="border border-black p-1.5 align-middle">
                    <p className="font-bold text-[11px] leading-tight text-slate-900">{item.teacher_name}</p>
                    <p className="text-[10px] text-gray-700 tracking-tight mt-0.5">{item.teacher_nip}</p>
                  </td>
                  <td className="border border-black p-1.5 text-center font-medium align-middle">
                    {item.subject}
                  </td>
                  {/* Nilai skala 1-100 murni (bukan prosentase, tanpa tanda %, tidak ada nilai 100) */}
                  <td className="border border-black p-1.5 text-center font-semibold align-middle">
                    {item.administrasi_score}
                  </td>
                  <td className="border border-black p-1.5 text-center font-semibold align-middle">
                    {item.observasi_score}
                  </td>
                  <td className="border border-black p-1.5 text-center font-semibold align-middle">
                    {item.perencanaan_score}
                  </td>
                  <td className="border border-black p-1.5 text-center font-semibold align-middle">
                    {item.pelaksanaan_score}
                  </td>
                  <td className="border border-black p-1.5 text-center font-semibold align-middle">
                    {item.evaluasi_score}
                  </td>
                  {/* Rata-rata skala 1-100 murni (desimal koma, bukan prosentase, tanpa tanda %) */}
                  <td className="border border-black p-1.5 text-center font-bold text-[11px] bg-slate-100/60 align-middle">
                    {item.average_display}
                  </td>
                  <td className="border border-black p-1.5 text-left text-[10px] leading-relaxed align-middle">
                    {item.follow_up_plan}
                  </td>
                </tr>
              ))
            )}

            {/* BARIS RATA-RATA KESELURUHAN (Jika menampilkan seluruh guru) */}
            {displayedItems.length > 1 && (
              <tr className="bg-gray-100 font-bold border-t-2 border-black text-center break-inside-avoid">
                <td colSpan={3} className="border border-black p-1.5 text-right pr-3 uppercase tracking-wider text-[10px]">
                  Rata-Rata Satuan Pendidikan
                </td>
                <td className="border border-black p-1.5">{avgAdministrasi}</td>
                <td className="border border-black p-1.5">{avgObservasi}</td>
                <td className="border border-black p-1.5">{avgPerencanaan}</td>
                <td className="border border-black p-1.5">{avgPelaksanaan}</td>
                <td className="border border-black p-1.5">{avgEvaluasi}</td>
                <td className="border border-black p-1.5 bg-gray-200 text-[11px]">{avgOverall}</td>
                <td className="border border-black p-1.5 text-left text-[9.5px] italic font-normal pl-2">
                  Tindak lanjut direalisasikan melalui Komunitas Belajar (Kombel) dan supervisi klinis.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* LEMBAR PENGESAHAN RESMI DENGAN TANDA TANGAN DIGITAL BARCODE */}
      <div className="flex justify-end mt-6 pr-6 break-inside-avoid">
        <div className="text-center w-80 space-y-1">
          <p className="text-[11px]">
            Sumberasih, {endorsementDate}
          </p>
          <p className="text-[11px] font-semibold">
            Kepala Sekolah SMA Negeri 1 Sumberasih
          </p>

          <div className="h-28 flex items-center justify-center my-1">
            {computedHeadmasterSignature ? (
              <div className="flex flex-col items-center">
                <img
                  src={computedHeadmasterSignature}
                  alt="Tanda Tangan / Barcode QR Kepala Sekolah"
                  className="w-20 h-20 object-contain"
                />
                <span className="text-[8px] text-gray-500 font-sans tracking-tight mt-0.5">
                  ✓ Dokumen Resmi Terverifikasi Digital
                </span>
              </div>
            ) : (
              <div className="w-20 h-20 border border-dashed border-gray-400 flex items-center justify-center text-[9px] text-gray-400">
                Barcode TTD
              </div>
            )}
          </div>

          <p className="font-bold underline text-[11.5px] tracking-wide">
            {headmasterName}
          </p>
          <p className="text-[10.5px]">
            NIP. {headmasterNip}
          </p>
        </div>
      </div>
    </div>
  );
}
