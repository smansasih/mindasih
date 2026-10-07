"use client";

import React, { useEffect, useState } from "react";
import { SupervisionScheduleItem } from "@/app/api/headmaster/supervision-schedule/route";
import { setDocumentPrintTitle, formatPersonNameWithTitle } from "@/lib/print-helpers";
import { generateDocumentSignatureQr, getAdminHeadmasterSignature } from "@/lib/documentSignature";

interface SupervisionSchedulePrintDocumentProps {
  schedules: SupervisionScheduleItem[];
  academicYear?: string;
  semester?: string;
  appConfig?: any;
  teacherUsers?: Array<{
    full_name: string;
    employee_number?: string;
    role?: string;
    position?: string;
  }>;
}

export default function SupervisionSchedulePrintDocument({
  schedules = [],
  academicYear = "2026/2027",
  semester = "Ganjil",
  appConfig,
  teacherUsers,
}: SupervisionSchedulePrintDocumentProps) {
  const [computedSupervisorSignature, setComputedSupervisorSignature] = useState<string | null>(null);
  const [computedHeadmasterSignature, setComputedHeadmasterSignature] = useState<string | null>(null);

  const schoolName = appConfig?.school_name || "SMA NEGERI 1 SUMBERASIH";
  const schoolLogo = appConfig?.school_logo_url || appConfig?.app_logo_url || null;
  const headmasterName = formatPersonNameWithTitle(
    (appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd").replace(/MUHLAS FAUZI/g, "Muhlas Fauzi")
  );
  const headmasterNip = appConfig?.headmaster_nip || "19770214 201001 1 013";
  const supervisorName = formatPersonNameWithTitle(
    appConfig?.supervisor_name || "Ning Tyastutik, S.Pd"
  );
  const supervisorNip = appConfig?.supervisor_nip || "123454321";

  useEffect(() => {
    if (typeof document !== "undefined") {
      setDocumentPrintTitle("jadwal_supervisi_akademik", "Semua_Guru");
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const docId = `SCH-${academicYear.replace(/[^a-zA-Z0-9]/g, "")}-${semester.toUpperCase()}`;
    const docTitle = `Jadwal Supervisi Akademik Guru TA ${academicYear} (${semester})`;

    async function loadSignatures() {
      // 1. Supervisor Signature
      try {
        const supQr = await generateDocumentSignatureQr({
          docId,
          docType: "schedule",
          documentTitle: docTitle,
          signerRole: "supervisor",
          supervisorName,
          supervisorNip,
          headmasterName,
          headmasterNip,
          schoolName,
          signedDate: new Date(),
        });
        if (isMounted) setComputedSupervisorSignature(supQr);
      } catch (err) {
        console.warn("Failed to generate supervisor signature:", err);
      }

      // 2. Headmaster Signature (Priority: Admin configured signature in DB -> Dynamic QR)
      const adminSig = await getAdminHeadmasterSignature(appConfig?.school_id);
      if (adminSig) {
        if (isMounted) setComputedHeadmasterSignature(adminSig);
      } else {
        try {
          const hmQr = await generateDocumentSignatureQr({
            docId,
            docType: "schedule",
            documentTitle: docTitle,
            signerRole: "headmaster",
            headmasterName,
            headmasterNip,
            schoolName,
            signedDate: new Date(),
          });
          if (isMounted) setComputedHeadmasterSignature(hmQr);
        } catch (err) {
          console.warn("Failed to generate headmaster signature QR:", err);
        }
      }
    }

    loadSignatures();

    return () => {
      isMounted = false;
    };
  }, [academicYear, semester, supervisorName, supervisorNip, headmasterName, headmasterNip, schoolName, appConfig?.school_id]);

  const getSupervisorRoleLabel = (supName?: string) => {
    if (!supName) return "Kepala Sekolah";
    const cleanSup = supName.trim().toLowerCase();
    const cleanHm = (headmasterName || "muhlas fauzi").trim().toLowerCase();

    if (cleanSup.includes("muhlas") || cleanSup === cleanHm) {
      return "Kepala Sekolah";
    }

    const match = teacherUsers?.find(
      (t) => t.full_name.trim().toLowerCase() === cleanSup
    );

    if (match?.role && match.role.toLowerCase() !== "guru") {
      return match.role;
    }
    if (match?.position && match.position.toLowerCase() !== "guru") {
      return match.position;
    }

    if (cleanSup.includes("sri yunati") || cleanSup.includes("sucik ambarwati")) {
      return "Guru / Wakil Kepala Sekolah";
    }

    if (match?.role) {
      return match.role;
    }

    return "Guru / Observer";
  };

  const formatDateId = (dateStr?: string) => {
    if (!dateStr) return "—";
    try {
      return new Date(dateStr).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const getPreObsStatusLabel = (status?: string) => {
    switch (status) {
      case "completed":
        return "Selesai Ditelaah";
      case "revision":
        return "Perlu Revisi";
      case "pending":
      case "scheduled":
        return "Menunggu Telaah";
      default:
        return "Selesai Ditelaah";
    }
  };

  const getObsStatusLabel = (status?: string) => {
    switch (status) {
      case "completed":
        return "Selesai Diobservasi";
      case "scheduled":
        return "Terjadwal";
      case "waiting":
        return "Menunggu Jadwal";
      default:
        return "Terjadwal";
    }
  };

  return (
    <div
      className="w-full max-w-[297mm] mx-auto bg-white text-black p-6 sm:p-10 leading-normal text-[11px] print:p-0 print:m-0 print:max-w-none print:shadow-none print:w-full font-serif"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      {/* Global Print A4 Landscape Styling */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          @page {
            size: A4 landscape;
            margin: 12mm 15mm 15mm 15mm;
          }
          *, *::before, *::after {
            box-sizing: border-box !important;
          }
          html, body {
            width: 100% !important;
            height: auto !important;
            min-height: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            color: black !important;
            font-family: 'Times New Roman', Times, serif !important;
          }
          body, html, #printable-area, .printable-document, table, th, td, p, h1, h2, h3, span, div {
            font-family: 'Times New Roman', Times, serif !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            background-color: white !important;
            color: black !important;
          }
          #printable-area, .printable-document {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          table {
            width: 100% !important;
            border-collapse: collapse !important;
            table-layout: fixed !important;
          }
          tr {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          thead {
            display: table-header-group !important;
          }
          tbody {
            display: table-row-group !important;
          }
          td, th {
            word-break: break-word !important;
            overflow-wrap: break-word !important;
          }
          .break-inside-avoid {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
        }
      `}} />

      {/* KOP RESMI SEKOLAH */}
      <div className="border-b-2 border-black pb-2 mb-4 text-center relative flex items-center justify-center min-h-[70px]">
        {schoolLogo && (
          <img
            src={schoolLogo}
            alt="Logo Sekolah"
            className="absolute left-0 top-0 w-14 h-14 sm:w-16 sm:h-16 object-contain"
          />
        )}
        <div className="px-12 sm:px-16 w-full">
          <p className="text-xs sm:text-[13px] font-bold uppercase tracking-wider text-black">
            JADWAL SUPERVISI AKADEMIK
          </p>
          <h2 className="text-lg sm:text-2xl font-black uppercase tracking-wide my-0.5 text-black">
            {schoolName}
          </h2>
          <p className="text-[10px] text-gray-700">
            TAHUN AJARAN {academicYear} (SEMESTER {semester.toUpperCase()}) • Jl. Raya Probolinggo - Surabaya KM. 08
          </p>
        </div>
      </div>

      {/* DESKRIPSI RINGKAS */}
      <p className="mb-3 text-justify leading-relaxed text-[11px]">
        Matriks perencanaan supervisi akademik membedakan secara terperinci waktu dan status pelaksanaan antara <strong>Tahap 1: Pra-Observasi (Telaah Perencanaan Pembelajaran / RPP)</strong> dan <strong>Tahap 2: Observasi Pelaksanaan Pembelajaran di Kelas</strong> berbasis Pembelajaran Mendalam (*Deep Learning*).
      </p>

      {/* TABEL MATRIKS JADWAL DUA TAHAPAN */}
      <table className="w-full border-collapse border border-black text-[10px] sm:text-[11px] print:text-[10px] mb-6">
        <thead>
          <tr className="bg-slate-100 print:bg-transparent border-b border-black text-center font-bold">
            <th rowSpan={2} className="border border-black p-1.5 w-7">No</th>
            <th rowSpan={2} className="border border-black p-1.5 w-40 text-left">Nama Guru / NIP</th>
            <th rowSpan={2} className="border border-black p-1.5 w-28 text-left">Mata Pelajaran &amp; Kelas</th>
            <th colSpan={2} className="border border-black p-1.5 text-center bg-slate-200/60 print:bg-transparent">
              Tahap 1: Pra-Observasi (Telaah RPP)
            </th>
            <th colSpan={2} className="border border-black p-1.5 text-center bg-slate-200/60 print:bg-transparent">
              Tahap 2: Observasi Kelas
            </th>
            <th rowSpan={2} className="border border-black p-1.5 text-left">Fokus Pengamatan</th>
            <th rowSpan={2} className="border border-black p-1.5 w-36 text-left">Supervisor</th>
          </tr>
          <tr className="bg-slate-100 print:bg-transparent border-b border-black text-center font-bold text-[9px] print:text-[9px]">
            <th className="border border-black p-1 w-20">Tanggal</th>
            <th className="border border-black p-1 w-24">Status</th>
            <th className="border border-black p-1 w-28">Tanggal &amp; Jam</th>
            <th className="border border-black p-1 w-24">Status</th>
          </tr>
        </thead>
        <tbody>
          {schedules.map((item, idx) => {
            const preDate = item.pre_observation_date || (item as any).rpp_deadline;
            const preStatus = item.pre_observation_status || ((item as any).status === "completed" ? "completed" : "pending");
            const obsDate = item.observation_date;
            const obsTime = item.observation_time_slot || (item as any).time_slot || "08.00 - 09.30 WIB";
            const obsStatus = item.observation_status || ((item as any).status === "completed" ? "completed" : "scheduled");

            return (
              <tr key={item.id || idx} className="border-b border-black align-top">
                <td className="border border-black p-1.5 text-center font-medium">{idx + 1}</td>
                <td className="border border-black p-1.5">
                  <div className="font-bold text-black">{formatPersonNameWithTitle(item.teacher_name)}</div>
                  <div className="text-[9px] text-slate-600 print:text-black">NIP. {item.teacher_nip || "—"}</div>
                </td>
                <td className="border border-black p-1.5">
                  <div className="font-semibold">{item.subject}</div>
                  <div className="text-[9px] text-slate-600 print:text-black">Kelas {item.class_name}</div>
                </td>
                {/* Tahap 1: Pra-Observasi */}
                <td className="border border-black p-1.5 text-center font-medium">
                  {formatDateId(preDate)}
                </td>
                <td className="border border-black p-1.5 text-center font-semibold text-[9.5px]">
                  {getPreObsStatusLabel(preStatus)}
                </td>
                {/* Tahap 2: Observasi Kelas */}
                <td className="border border-black p-1.5 text-center">
                  <div className="font-bold">{formatDateId(obsDate)}</div>
                  <div className="text-[9px] text-slate-600 print:text-black">{obsTime}</div>
                </td>
                <td className="border border-black p-1.5 text-center font-semibold text-[9.5px]">
                  {getObsStatusLabel(obsStatus)}
                </td>
                <td className="border border-black p-1.5 text-justify">
                  {item.focus_area || "Implementasi Pembelajaran Mendalam & Keterpaduan Asesmen"}
                </td>
                <td className="border border-black p-1.5">
                  <div className="font-semibold">{formatPersonNameWithTitle(item.supervisor_name) || headmasterName}</div>
                  <div className="text-[9px] text-slate-700 print:text-black font-medium">
                    {getSupervisorRoleLabel(item.supervisor_name)}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* PENGESAHAN TANDA TANGAN DUA KOLOM */}
      <div className="mt-8 break-inside-avoid">
        <div className="flex justify-between items-start text-xs sm:text-sm print:text-xs px-8">
          {/* Kolom Kiri: Pengawas Pembina */}
          <div className="text-center w-72">
            <p className="mb-0.5">Mengetahui,</p>
            <p className="font-medium mb-1">Pengawas Pembina SMA Cabdin Probolinggo</p>
            <div className="h-20 flex items-center justify-center my-1">
              {computedSupervisorSignature ? (
                <img
                  src={computedSupervisorSignature}
                  alt="Tanda Tangan / Barcode Pengawas Pembina"
                  className="max-h-20 max-w-full object-contain"
                />
              ) : (
                <div className="h-20"></div>
              )}
            </div>
            <p className="font-bold underline tracking-wide">
              {supervisorName}
            </p>
            <p className="text-[11px] print:text-[10px]">NIP. {supervisorNip}</p>
          </div>

          {/* Kolom Kanan: Kepala Sekolah */}
          <div className="text-center w-72">
            <p className="mb-0.5">
              Sumberasih, {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
            </p>
            <p className="font-medium mb-1">Kepala SMA Negeri 1 Sumberasih</p>
            <div className="h-20 flex items-center justify-center my-1">
              {computedHeadmasterSignature ? (
                <img
                  src={computedHeadmasterSignature}
                  alt="Tanda Tangan / Barcode Kepala Sekolah"
                  className="max-h-20 max-w-full object-contain"
                />
              ) : (
                <div className="h-20"></div>
              )}
            </div>
            <p className="font-bold underline tracking-wide">
              {headmasterName}
            </p>
            <p className="text-[11px] print:text-[10px]">NIP. {headmasterNip}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
