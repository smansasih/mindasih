"use client";

import React, { useEffect, useState } from "react";
import { formatHeadmasterFormalName, setDocumentPrintTitle } from "@/lib/print-helpers";
import {
  TeacherAdminSupervisionRecord,
  TeacherAdminSupervisionType,
  ADMINISTRATION_SUPERVISION_ITEMS,
  ATP_SUPERVISION_ITEMS,
  LEARNING_EXECUTION_ITEMS,
  SupervisionItemDef,
} from "@/types/teacher-administration-supervision";
import {
  getAdminHeadmasterSignature,
  getTeacherSignature,
  generateDocumentSignatureQr,
} from "@/lib/documentSignature";

interface TeacherAdminSupervisionPrintDocumentProps {
  record?: TeacherAdminSupervisionRecord | null;
  instrumentType?: TeacherAdminSupervisionType;
  appConfig?: any;
  isBlank?: boolean;
  headmasterSignature?: string | null;
  teacherSignature?: string | null;
}

export default function TeacherAdminSupervisionPrintDocument({
  record,
  instrumentType = "administrasi",
  appConfig,
  isBlank = false,
  headmasterSignature,
  teacherSignature,
}: TeacherAdminSupervisionPrintDocumentProps) {
  const activeType = record?.instrument_type || instrumentType;

  const [computedHeadmasterSignature, setComputedHeadmasterSignature] = useState<string | null>(headmasterSignature || null);
  const [computedTeacherSignature, setComputedTeacherSignature] = useState<string | null>(teacherSignature || null);

  const schoolName = appConfig?.school_name || "SMA NEGERI 1 SUMBERASIH";
  const schoolLogo = appConfig?.school_logo_url || appConfig?.app_logo_url || null;
  const schoolAddress =
    appConfig?.school_address ||
    "Jl. Raya Probolinggo - Surabaya KM. 08, Kec. Sumberasih, Kab. Probolinggo";
  const headmasterName = formatHeadmasterFormalName(
    record?.supervisor_name || appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd"
  );
  const headmasterNip =
    record?.supervisor_nip || appConfig?.headmaster_nip || "19770214 201001 1 013";

  const teacherName = record?.teacher_name || "";
  const teacherNip = record?.teacher_nip || "";
  const subject = record?.subject || "";
  const className = record?.class_name || "";
  const teachingHours = record?.teaching_hours || "";
  const topic = record?.topic || "";
  const dateFormatted = record?.supervision_date
    ? new Date(record.supervision_date).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

  useEffect(() => {
    if (typeof document !== "undefined") {
      let docTitle = "supervisi_administrasi_guru";
      if (activeType === "administrasi") docTitle = "supervisi_administrasi_pembelajaran";
      else if (activeType === "atp") docTitle = "supervisi_penelaahan_atp";
      else if (activeType === "pelaksanaan") docTitle = "supervisi_pelaksanaan_pembelajaran";

      const suffix = isBlank ? "blanko" : teacherName ? teacherName.replace(/[^a-zA-Z0-9]/g, "_") : "guru";
      setDocumentPrintTitle(docTitle, suffix);
    }
  }, [activeType, isBlank, teacherName]);

  // Determine items and column headers based on activeType
  let items: SupervisionItemDef[] = ADMINISTRATION_SUPERVISION_ITEMS;
  let titleText = "INSTRUMEN SUPERVISI AKADEMIK";
  let subtitleText = "ADMINISTRASI PEMBELAJARAN";
  let maxScore = 24;

  if (activeType === "administrasi") {
    items = ADMINISTRATION_SUPERVISION_ITEMS;
    titleText = "INSTRUMEN SUPERVISI AKADEMIK";
    subtitleText = "ADMINISTRASI PEMBELAJARAN";
    maxScore = 24;
  } else if (activeType === "atp") {
    items = ATP_SUPERVISION_ITEMS;
    titleText = "INSTRUMEN SUPERVISI AKADEMIK";
    subtitleText = "PENELAAHAN ALUR TUJUAN PEMBELAJARAN (ATP)";
    maxScore = 24;
  } else if (activeType === "pelaksanaan") {
    items = LEARNING_EXECUTION_ITEMS;
    titleText = "INSTRUMEN SUPERVISI AKADEMIK";
    subtitleText = "SUPERVISI PELAKSANAAN PEMBELAJARAN";
    maxScore = 26;
  }

  // Load / Compute Digital Signatures (Headmaster and Teacher)
  useEffect(() => {
    let isMounted = true;

    async function setupSignatures() {
      // 1. Headmaster Signature & Barcode
      if (headmasterSignature) {
        if (isMounted) setComputedHeadmasterSignature(headmasterSignature);
      } else {
        const adminSig = await getAdminHeadmasterSignature(appConfig?.school_id);
        if (adminSig) {
          if (isMounted) setComputedHeadmasterSignature(adminSig);
        } else {
          try {
            const qr = await generateDocumentSignatureQr({
              docId: record?.id || `tas-${Date.now()}`,
              docType: activeType,
              documentTitle: `Supervisi Administrasi Guru (${subtitleText})`,
              signerRole: "headmaster",
              signerName: headmasterName,
              signerNip: headmasterNip,
              teacherName: teacherName || "Guru",
              teacherNip: teacherNip || "—",
              subject,
              className,
              headmasterName,
              headmasterNip,
              schoolName,
              signedDate: record?.supervision_date || new Date(),
            });
            if (isMounted) setComputedHeadmasterSignature(qr);
          } catch (err) {
            console.warn("Failed to generate dynamic headmaster QR:", err);
          }
        }
      }

      // 2. Teacher Signature & Barcode
      if (isBlank) {
        if (isMounted) setComputedTeacherSignature(null);
      } else if (teacherSignature) {
        if (isMounted) setComputedTeacherSignature(teacherSignature);
      } else if (teacherName) {
        const existingSig = await getTeacherSignature(record?.teacher_id, teacherName, teacherNip);
        if (existingSig) {
          if (isMounted) setComputedTeacherSignature(existingSig);
        } else {
          try {
            const qr = await generateDocumentSignatureQr({
              docId: record?.id || `tas-${Date.now()}`,
              docType: activeType,
              documentTitle: `Supervisi Administrasi Guru (${subtitleText})`,
              signerRole: "teacher",
              signerName: teacherName,
              signerNip: teacherNip,
              teacherName,
              teacherNip,
              subject,
              className,
              headmasterName,
              headmasterNip,
              schoolName,
              signedDate: record?.supervision_date || new Date(),
            });
            if (isMounted) setComputedTeacherSignature(qr);
          } catch (err) {
            console.warn("Failed to generate dynamic teacher QR:", err);
          }
        }
      }
    }

    setupSignatures();

    return () => {
      isMounted = false;
    };
  }, [
    record?.id,
    record?.teacher_id,
    record?.supervision_date,
    headmasterSignature,
    teacherSignature,
    teacherName,
    teacherNip,
    subject,
    className,
    headmasterName,
    headmasterNip,
    schoolName,
    activeType,
    subtitleText,
    isBlank,
    appConfig?.school_id,
  ]);

  const scores = record?.scores || {};
  const notesPerItem = record?.notes_per_item || {};
  const totalScore = record?.total_score ?? 0;
  const percentage = record?.percentage ?? 0;
  const predicate = record?.predicate || (percentage >= 91 ? "Sangat Baik" : percentage >= 81 ? "Baik" : percentage >= 71 ? "Cukup" : "Kurang");

  return (
    <div
      className="w-full max-w-[210mm] mx-auto bg-white text-black p-6 sm:p-10 leading-normal text-[11px] print:p-0 print:m-0 print:max-w-none print:shadow-none print:w-full font-serif"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      {/* Global Print Isolation Styles */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          @page {
            size: A4 portrait;
            margin: 12mm 15mm 15mm 15mm;
          }
          *, *::before, *::after {
            box-sizing: border-box !important;
          }
          html, body {
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            color: black !important;
            font-family: 'Times New Roman', Times, serif !important;
          }
          table {
            width: 100% !important;
            border-collapse: collapse !important;
            page-break-inside: auto !important;
            break-inside: auto !important;
          }
          thead {
            display: table-header-group !important;
          }
          tbody {
            display: table-row-group !important;
          }
          tr {
            page-break-inside: auto !important;
            break-inside: auto !important;
          }
          td, th {
            word-break: break-word !important;
            overflow-wrap: break-word !important;
            border-color: #000 !important;
          }
          .avoid-break-inside {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
      `,
        }}
      />

      {/* KOP RESMI SEKOLAH KEDINASAN */}
      <div className="relative flex items-center justify-between pb-2 avoid-break-inside text-[11px] sm:text-[12px] font-serif">
        {schoolLogo ? (
          <img
            src={schoolLogo}
            alt="Logo Sekolah"
            className="w-16 h-16 sm:w-20 sm:h-20 object-contain flex-shrink-0 absolute left-0 top-1/2 -translate-y-1/2"
          />
        ) : (
          <div className="w-16 h-16 border border-gray-400 flex items-center justify-center text-[10px] text-gray-500 flex-shrink-0 absolute left-0 top-1/2 -translate-y-1/2 font-sans">
            LOGO
          </div>
        )}
        <div className="w-full text-center px-16 sm:px-20 text-[11px] sm:text-[12px] leading-tight">
          <p className="text-[12px] sm:text-[13px] uppercase tracking-wider font-semibold text-black leading-tight">
            Pemerintah Provinsi Jawa Timur
          </p>
          <p className="text-[12px] sm:text-[13px] uppercase tracking-wider font-semibold text-black leading-tight">
            Dinas Pendidikan
          </p>
          <h2 className="text-[14px] sm:text-[16px] font-bold uppercase tracking-wide my-0.5 text-black leading-tight">
            {schoolName}
          </h2>
          <p className="text-[10px] sm:text-[11px] text-gray-800 leading-snug">
            {schoolAddress}
          </p>
        </div>
      </div>

      {/* GARIS GANDA KOP KEDINASAN */}
      <div className="border-b-[3px] border-black mt-1 avoid-break-inside"></div>
      <div className="border-b border-black mt-[2px] mb-4 avoid-break-inside"></div>

      {/* JUDUL DOKUMEN */}
      <div className="text-center mb-4 avoid-break-inside">
        <h1 className="text-[13px] sm:text-[14px] font-bold uppercase tracking-wide text-black">
          {titleText}
        </h1>
        <p className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-wider text-black mt-0.5">
          {subtitleText}
        </p>
        {record?.academic_year && (
          <p className="text-[10px] text-gray-700 italic">
            Tahun Ajaran {record.academic_year} &bull; Semester {record.semester || "Ganjil"}
          </p>
        )}
      </div>

      {/* IDENTITAS */}
      <div className="mb-4 text-[11px] print:text-[10.5px] leading-relaxed avoid-break-inside">
        <table className="w-full border-collapse">
          <tbody>
            <tr>
              <td className="w-48 py-0.5 font-medium text-black">Nama Sekolah</td>
              <td className="w-3 py-0.5">:</td>
              <td className="py-0.5 font-bold uppercase text-black">{schoolName}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium text-black">Nama Guru</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5 text-black font-semibold">
                {isBlank ? "………………………………………………………………………………" : teacherName || "—"}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium text-black">Mata Pelajaran</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5 text-black">
                {isBlank ? "………………………………………………………………………………" : subject || "—"}
              </td>
            </tr>
            {activeType === "administrasi" && (
              <tr>
                <td className="py-0.5 font-medium text-black">Jumlah Jam Tatap Muka</td>
                <td className="py-0.5">:</td>
                <td className="py-0.5 text-black">
                  {isBlank ? "………………………………………………………………………………" : teachingHours || "—"}
                </td>
              </tr>
            )}
            {activeType === "atp" && (
              <tr>
                <td className="py-0.5 font-medium text-black">Kelas / Semester</td>
                <td className="py-0.5">:</td>
                <td className="py-0.5 text-black">
                  {isBlank ? "………………………………………………………………………………" : className || "—"}
                </td>
              </tr>
            )}
            {activeType === "pelaksanaan" && (
              <tr>
                <td className="py-0.5 font-medium text-black">Materi / Topik / Tema</td>
                <td className="py-0.5">:</td>
                <td className="py-0.5 text-black">
                  {isBlank ? "………………………………………………………………………………" : topic || "—"}
                </td>
              </tr>
            )}
            {!isBlank && record?.supervision_date && (
              <tr>
                <td className="py-0.5 font-medium text-black">Tanggal Supervisi</td>
                <td className="py-0.5">:</td>
                <td className="py-0.5 text-black">{dateFormatted}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* TABEL PENILAIAN INSTRUMEN */}
      <div className="mb-4">
        {/* 1. INSTRUMEN ADMINISTRASI PEMBELAJARAN */}
        {activeType === "administrasi" && (
          <table className="w-full border-collapse border border-black text-[10.5px] print:text-[10px]">
            <thead>
              <tr className="bg-slate-100 print:bg-transparent text-center font-bold">
                <th rowSpan={2} className="border border-black px-1.5 py-2 w-[5%]">No</th>
                <th rowSpan={2} className="border border-black px-2 py-2 w-[43%] text-left">
                  Komponen Administrasi Pembelajaran
                </th>
                <th colSpan={3} className="border border-black px-1 py-1 w-[32%] text-center">
                  Kondisi
                </th>
                <th rowSpan={2} className="border border-black px-2 py-2 w-[20%] text-center">
                  Keterangan / Catatan
                </th>
              </tr>
              <tr className="bg-slate-100 print:bg-transparent text-center font-semibold text-[9.5px]">
                <th className="border border-black px-1 py-1 w-[10%]">Tidak Ada (0)</th>
                <th className="border border-black px-1 py-1 w-[12%]">Ada tdk sesuai (1)</th>
                <th className="border border-black px-1 py-1 w-[10%]">Ada & sesuai (2)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const itemScore = isBlank ? null : scores[item.item_no];
                const note = isBlank ? "" : notesPerItem[item.item_no] || "";
                return (
                  <tr key={item.item_no} className="align-middle">
                    <td className="border border-black px-1.5 py-1.5 text-center font-bold">
                      {item.item_no}.
                    </td>
                    <td className="border border-black px-2 py-1.5 font-medium">
                      {item.name}
                    </td>
                    <td className="border border-black px-1 py-1.5 text-center">
                      {itemScore === 0 ? <span className="font-bold text-sm">✓</span> : null}
                    </td>
                    <td className="border border-black px-1 py-1.5 text-center">
                      {itemScore === 1 ? <span className="font-bold text-sm">✓</span> : null}
                    </td>
                    <td className="border border-black px-1 py-1.5 text-center">
                      {itemScore === 2 ? <span className="font-bold text-sm">✓</span> : null}
                    </td>
                    <td className="border border-black px-2 py-1.5 text-[10px]">
                      {note}
                    </td>
                  </tr>
                );
              })}
              {!isBlank && (
                <>
                  <tr className="bg-slate-50 print:bg-transparent font-bold">
                    <td colSpan={2} className="border border-black px-2 py-1.5 text-right uppercase">
                      Jumlah
                    </td>
                    <td className="border border-black px-1 py-1.5 text-center">
                      {Object.values(scores).filter((v) => v === 0).length}
                    </td>
                    <td className="border border-black px-1 py-1.5 text-center">
                      {Object.values(scores).filter((v) => v === 1).length}
                    </td>
                    <td className="border border-black px-1 py-1.5 text-center">
                      {Object.values(scores).filter((v) => v === 2).length}
                    </td>
                    <td className="border border-black px-2 py-1.5 text-center text-[10px]">
                      —
                    </td>
                  </tr>
                  <tr className="bg-slate-100 print:bg-transparent font-bold">
                    <td colSpan={2} className="border border-black px-2 py-1.5 text-right uppercase">
                      Skor Total
                    </td>
                    <td colSpan={3} className="border border-black px-2 py-1.5 text-center text-sm font-black">
                      {totalScore} / {maxScore}
                    </td>
                    <td className="border border-black px-2 py-1.5 text-center font-bold text-xs">
                      Nilai: {percentage}%
                    </td>
                  </tr>
                  <tr className="bg-slate-100 print:bg-transparent font-bold">
                    <td colSpan={2} className="border border-black px-2 py-1.5 text-right uppercase">
                      Ketercapaian
                    </td>
                    <td colSpan={4} className="border border-black px-2 py-1.5 text-center font-bold uppercase text-xs">
                      {predicate}
                    </td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        )}

        {/* 2. INSTRUMEN PENELAAHAN ALUR TUJUAN PEMBELAJARAN (ATP) */}
        {activeType === "atp" && (
          <table className="w-full border-collapse border border-black text-[10.5px] print:text-[10px]">
            <thead>
              <tr className="bg-slate-100 print:bg-transparent text-center font-bold">
                <th rowSpan={2} className="border border-black px-1.5 py-2 w-[5%]">No</th>
                <th rowSpan={2} className="border border-black px-2 py-2 w-[43%] text-left">
                  Komponen / Indikator Penilaian
                </th>
                <th colSpan={3} className="border border-black px-1 py-1 w-[32%] text-center">
                  Penilaian
                </th>
                <th rowSpan={2} className="border border-black px-2 py-2 w-[20%] text-center">
                  Catatan
                </th>
              </tr>
              <tr className="bg-slate-100 print:bg-transparent text-center font-semibold text-[9.5px]">
                <th className="border border-black px-1 py-1 w-[10%]">Tdk Sesuai (0)</th>
                <th className="border border-black px-1 py-1 w-[12%]">Kurang Sesuai (1)</th>
                <th className="border border-black px-1 py-1 w-[10%]">Sesuai / Ya (2)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => {
                const itemScore = isBlank ? null : scores[item.item_no];
                const note = isBlank ? "" : notesPerItem[item.item_no] || "";
                const isNewCategory =
                  item.category && (idx === 0 || items[idx - 1].category !== item.category);

                return (
                  <React.Fragment key={item.item_no}>
                    {isNewCategory && (
                      <tr className="bg-slate-50 print:bg-slate-100/60 font-bold">
                        <td colSpan={6} className="border border-black px-2 py-1 text-left text-black uppercase text-[10px]">
                          {item.category}
                        </td>
                      </tr>
                    )}
                    <tr className="align-middle">
                      <td className="border border-black px-1.5 py-1.5 text-center font-bold">
                        {item.item_no}
                      </td>
                      <td className="border border-black px-2 py-1.5 font-medium">
                        {item.name}
                      </td>
                      <td className="border border-black px-1 py-1.5 text-center">
                        {itemScore === 0 ? <span className="font-bold text-sm">✓</span> : null}
                      </td>
                      <td className="border border-black px-1 py-1.5 text-center">
                        {itemScore === 1 ? <span className="font-bold text-sm">✓</span> : null}
                      </td>
                      <td className="border border-black px-1 py-1.5 text-center">
                        {itemScore === 2 ? <span className="font-bold text-sm">✓</span> : null}
                      </td>
                      <td className="border border-black px-2 py-1.5 text-[10px]">
                        {note}
                      </td>
                    </tr>
                  </React.Fragment>
                );
              })}
              {!isBlank && (
                <>
                  <tr className="bg-slate-50 print:bg-transparent font-bold">
                    <td colSpan={2} className="border border-black px-2 py-1.5 text-right uppercase">
                      Jumlah
                    </td>
                    <td className="border border-black px-1 py-1.5 text-center">
                      {Object.values(scores).filter((v) => v === 0).length}
                    </td>
                    <td className="border border-black px-1 py-1.5 text-center">
                      {Object.values(scores).filter((v) => v === 1).length}
                    </td>
                    <td className="border border-black px-1 py-1.5 text-center">
                      {Object.values(scores).filter((v) => v === 2).length}
                    </td>
                    <td className="border border-black px-2 py-1.5 text-center text-[10px]">
                      —
                    </td>
                  </tr>
                  <tr className="bg-slate-100 print:bg-transparent font-bold">
                    <td colSpan={2} className="border border-black px-2 py-1.5 text-right uppercase">
                      Skor Total
                    </td>
                    <td colSpan={3} className="border border-black px-2 py-1.5 text-center text-sm font-black">
                      {totalScore} / {maxScore}
                    </td>
                    <td className="border border-black px-2 py-1.5 text-center font-bold text-xs">
                      Nilai: {percentage}%
                    </td>
                  </tr>
                  <tr className="bg-slate-100 print:bg-transparent font-bold">
                    <td colSpan={2} className="border border-black px-2 py-1.5 text-right uppercase">
                      Nilai Akhir & Ketercapaian
                    </td>
                    <td colSpan={4} className="border border-black px-2 py-1.5 text-center font-bold uppercase text-xs">
                      {predicate} ({percentage}%)
                    </td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        )}

        {/* 3. INSTRUMEN SUPERVISI PELAKSANAAN PEMBELAJARAN */}
        {activeType === "pelaksanaan" && (
          <table className="w-full border-collapse border border-black text-[10.5px] print:text-[10px]">
            <thead>
              <tr className="bg-slate-100 print:bg-transparent text-center font-bold">
                <th rowSpan={2} className="border border-black px-1.5 py-2 w-[5%]">No</th>
                <th rowSpan={2} className="border border-black px-2 py-2 w-[43%] text-left">
                  Aspek yang diamati: Pelaksanaan Pembelajaran
                </th>
                <th colSpan={2} className="border border-black px-1 py-1 w-[20%] text-center">
                  Ya
                </th>
                <th rowSpan={2} className="border border-black px-1 py-1 w-[10%] text-center">
                  Tidak (0)
                </th>
                <th rowSpan={2} className="border border-black px-2 py-2 w-[22%] text-center">
                  Catatan
                </th>
              </tr>
              <tr className="bg-slate-100 print:bg-transparent text-center font-semibold text-[9.5px]">
                <th className="border border-black px-1 py-1 w-[10%]">Sudah Lengkap / Sesuai (2)</th>
                <th className="border border-black px-1 py-1 w-[10%]">Kurang Lengkap / Sesuai (1)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => {
                const itemScore = isBlank ? null : scores[item.item_no];
                const note = isBlank ? "" : notesPerItem[item.item_no] || "";
                const isNewCategory =
                  item.category && (idx === 0 || items[idx - 1].category !== item.category);
                const isNewSubCategory =
                  item.sub_category && (idx === 0 || items[idx - 1].sub_category !== item.sub_category);

                return (
                  <React.Fragment key={item.item_no}>
                    {isNewCategory && (
                      <tr className="bg-slate-100 print:bg-slate-200/60 font-bold">
                        <td colSpan={6} className="border border-black px-2 py-1 text-left text-black uppercase text-[10.5px]">
                          {item.category}
                        </td>
                      </tr>
                    )}
                    {isNewSubCategory && (
                      <tr className="bg-slate-50 print:bg-slate-100/60 font-semibold">
                        <td colSpan={6} className="border border-black px-3 py-1 text-left text-slate-800 text-[10px]">
                          {item.sub_category}
                        </td>
                      </tr>
                    )}
                    <tr className="align-middle">
                      <td className="border border-black px-1.5 py-1 text-center font-bold">
                        {item.item_no}
                      </td>
                      <td className="border border-black px-2 py-1 leading-tight">
                        {item.name}
                      </td>
                      <td className="border border-black px-1 py-1 text-center">
                        {itemScore === 2 ? <span className="font-bold text-sm">✓</span> : null}
                      </td>
                      <td className="border border-black px-1 py-1 text-center">
                        {itemScore === 1 ? <span className="font-bold text-sm">✓</span> : null}
                      </td>
                      <td className="border border-black px-1 py-1 text-center">
                        {itemScore === 0 ? <span className="font-bold text-sm">✓</span> : null}
                      </td>
                      <td className="border border-black px-2 py-1 text-[10px]">
                        {note}
                      </td>
                    </tr>
                  </React.Fragment>
                );
              })}
              {!isBlank && (
                <>
                  <tr className="bg-slate-100 print:bg-transparent font-bold">
                    <td colSpan={2} className="border border-black px-2 py-1.5 text-right uppercase">
                      Skor Total
                    </td>
                    <td colSpan={3} className="border border-black px-2 py-1.5 text-center text-sm font-black">
                      {totalScore} / {maxScore}
                    </td>
                    <td className="border border-black px-2 py-1.5 text-center font-bold text-xs">
                      Nilai: {percentage}%
                    </td>
                  </tr>
                  <tr className="bg-slate-100 print:bg-transparent font-bold">
                    <td colSpan={2} className="border border-black px-2 py-1.5 text-right uppercase">
                      Ketercapaian
                    </td>
                    <td colSpan={4} className="border border-black px-2 py-1.5 text-center font-bold uppercase text-xs">
                      {predicate}
                    </td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* KRITERIA KETERCAPAIAN DAN RUMUS PENILAIAN */}
      <div className="avoid-break-inside text-[10px] text-gray-800 border border-black p-2 mb-3 bg-slate-50 print:bg-transparent">
        <div className="font-bold mb-0.5">
          Keterangan Perhitungan: Nilai Akhir = (Skor Perolehan / {maxScore}) &times; 100%
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[9.5px]">
          <span>&bull; 91% - 100% = <strong>Sangat Baik</strong></span>
          <span>&bull; 81% - 90% = <strong>Baik</strong></span>
          <span>&bull; 71% - 80% = <strong>Cukup</strong></span>
          <span>&bull; Dibawah 71% = <strong>Kurang</strong></span>
        </div>
      </div>

      {/* CATATAN DAN TINDAK LANJUT */}
      <div className="avoid-break-inside text-[10.5px] border border-black p-3 mb-4 space-y-2">
        <div>
          <span className="font-bold">Catatan Supervisor:</span>
          {isBlank ? (
            <div className="h-10 border-b border-dotted border-gray-400 mt-1"></div>
          ) : (
            <p className="mt-0.5 text-slate-800 whitespace-pre-wrap">
              {record?.general_notes || "—"}
            </p>
          )}
        </div>
        <div>
          <span className="font-bold">Tindak Lanjut:</span>
          {isBlank ? (
            <div className="h-10 border-b border-dotted border-gray-400 mt-1"></div>
          ) : (
            <p className="mt-0.5 text-slate-800 whitespace-pre-wrap">
              {record?.follow_up || "—"}
            </p>
          )}
        </div>
      </div>

      {/* LEMBAR PENGESAHAN TANDA TANGAN */}
      <div className="avoid-break-inside mt-6 text-[11px] print:text-[10.5px]">
        <table className="w-full text-center border-collapse">
          <tbody>
            <tr>
              <td className="w-1/2 align-top pb-1">
                Mengetahui,<br />
                Guru yang Disupervisi
              </td>
              <td className="w-1/2 align-top pb-1">
                Sumberasih, {dateFormatted || "……………………………………"} 20...<br />
                Kepala Sekolah / Tim Supervisi
              </td>
            </tr>
            <tr>
              <td className="align-top py-1">
                <div className="h-20 flex items-center justify-center my-1">
                  {!isBlank && computedTeacherSignature ? (
                    <img
                      src={computedTeacherSignature}
                      alt="Tanda Tangan / Barcode Guru"
                      className="max-h-20 max-w-full object-contain mx-auto"
                    />
                  ) : (
                    <div className="h-20"></div>
                  )}
                </div>
                <div className="font-bold underline uppercase">
                  {isBlank ? "………………………………………………………" : teacherName || "………………………………………………………"}
                </div>
                <div>NIP. {isBlank ? "………………………………………………" : teacherNip || "—"}</div>
              </td>
              <td className="align-top py-1">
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
                <div className="font-bold underline uppercase">{headmasterName}</div>
                <div>NIP. {headmasterNip}</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
