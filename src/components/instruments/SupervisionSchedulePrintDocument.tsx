"use client";

import React, { useEffect } from "react";
import { SupervisionScheduleItem } from "@/app/api/headmaster/supervision-schedule/route";
import { setDocumentPrintTitle } from "@/lib/print-helpers";

interface SupervisionSchedulePrintDocumentProps {
  schedules: SupervisionScheduleItem[];
  academicYear?: string;
  semester?: string;
  appConfig?: any;
}

export default function SupervisionSchedulePrintDocument({
  schedules = [],
  academicYear = "2026/2027",
  semester = "Ganjil",
  appConfig,
}: SupervisionSchedulePrintDocumentProps) {
  const schoolName = appConfig?.school_name || "SMA NEGERI 1 SUMBERASIH";
  const schoolLogo = appConfig?.school_logo_url || appConfig?.app_logo_url || null;
  const headmasterName = (appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd").replace(/MUHLAS FAUZI/g, "Muhlas Fauzi");
  const headmasterNip = appConfig?.headmaster_nip || "19770214 201001 1 013";

  useEffect(() => {
    if (typeof document !== "undefined") {
      setDocumentPrintTitle("jadwal_supervisi_akademik", "Semua_Guru");
    }
  }, []);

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

      {/* KOP / LOGO SEKOLAH */}
      {schoolLogo && (
        <div className="flex justify-center items-center mb-2 print:mb-1">
          <img
            src={schoolLogo}
            alt="Logo Sekolah"
            className="h-12 print:h-10 w-auto object-contain max-w-[100px]"
          />
        </div>
      )}

      {/* JUDUL DOKUMEN */}
      <div className="text-center mb-4 print:mb-3">
        <h1 className="text-xs sm:text-[14px] font-bold uppercase tracking-wider text-black max-w-none mx-auto leading-tight">
          PROGRAM DAN MATRIKS JADWAL SUPERVISI AKADEMIK
        </h1>
        <p className="text-[11px] font-bold uppercase text-black mt-0.5">
          {schoolName} — TAHUN AJARAN {academicYear} (SEMESTER {semester.toUpperCase()})
        </p>
      </div>

      {/* DESKRIPSI RINGKAS */}
      <p className="mb-3 text-justify leading-relaxed text-[11px]">
        Matriks perencanaan supervisi akademik ini memuat jadwal tahapan supervisi klinis berbasis Pembelajaran Mendalam (*Deep Learning*), meliputi batas telaah perencanaan pembelajaran (Pra-Observasi: Instrumen 1 &amp; 2) dan pelaksanaan observasi pembelajaran langsung di ruang kelas (Instrumen 3 &amp; 4).
      </p>

      {/* TABEL MATRIKS JADWAL */}
      <table className="w-full border-collapse border border-black text-[10px] sm:text-[11px] print:text-[10px] mb-6">
        <thead>
          <tr className="bg-slate-100 print:bg-transparent border-b border-black text-center font-bold">
            <th className="border border-black p-1.5 w-8">No</th>
            <th className="border border-black p-1.5 w-44 text-left">Nama Guru / NIP</th>
            <th className="border border-black p-1.5 w-32 text-left">Mata Pelajaran &amp; Kelas</th>
            <th className="border border-black p-1.5 w-24">Batas Telaah RPP (Instrumen 1-2)</th>
            <th className="border border-black p-1.5 w-36">Jadwal Observasi Kelas (Instrumen 3-4)</th>
            <th className="border border-black p-1.5 text-left">Fokus Pengamatan / Sasaran Pengembangan</th>
            <th className="border border-black p-1.5 w-36 text-left">Supervisor</th>
            <th className="border border-black p-1.5 w-20">Status</th>
          </tr>
        </thead>
        <tbody>
          {schedules.map((item, idx) => (
            <tr key={item.id || idx} className="border-b border-black align-top">
              <td className="border border-black p-1.5 text-center font-medium">{idx + 1}</td>
              <td className="border border-black p-1.5">
                <div className="font-bold text-black">{item.teacher_name}</div>
                <div className="text-[9px] text-slate-600 print:text-black">NIP. {item.teacher_nip || "—"}</div>
              </td>
              <td className="border border-black p-1.5">
                <div className="font-semibold">{item.subject}</div>
                <div className="text-[9px] text-slate-600 print:text-black">Kelas {item.class_name}</div>
              </td>
              <td className="border border-black p-1.5 text-center font-medium">
                {formatDateId(item.rpp_deadline)}
              </td>
              <td className="border border-black p-1.5 text-center">
                <div className="font-bold">{formatDateId(item.observation_date)}</div>
                <div className="text-[9px] text-slate-600 print:text-black">{item.time_slot}</div>
              </td>
              <td className="border border-black p-1.5 text-justify">
                {item.focus_area || "Implementasi Pembelajaran Mendalam & Keterpaduan Asesmen"}
              </td>
              <td className="border border-black p-1.5">
                <div className="font-semibold">{item.supervisor_name || headmasterName}</div>
                <div className="text-[9px] text-slate-600 print:text-black">Kepala Sekolah</div>
              </td>
              <td className="border border-black p-1.5 text-center font-bold">
                {item.status === "completed" ? "Terlaksana" : "Terjadwal"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* PENGESAHAN TANDA TANGAN DUA KOLOM */}
      <div className="mt-8 break-inside-avoid">
        <div className="flex justify-between items-start text-xs sm:text-sm print:text-xs">
          {/* Kolom Kiri: Pengawas Pembina */}
          <div className="text-center w-72">
            <p className="mb-0.5">Mengetahui,</p>
            <p className="font-medium mb-16">Pengawas Pembina SMA Cabdin Probolinggo</p>
            <p className="font-bold underline uppercase tracking-wide">
              Drs. H. Ahmad Fauzan, M.Pd
            </p>
            <p className="text-[11px] print:text-[10px]">NIP. 19680514 199403 1 008</p>
          </div>

          {/* Kolom Kanan: Kepala Sekolah */}
          <div className="text-center w-72">
            <p className="mb-0.5">
              Sumberasih, {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
            </p>
            <p className="font-medium mb-16">Kepala SMA Negeri 1 Sumberasih</p>
            <p className="font-bold underline uppercase tracking-wide">
              {headmasterName}
            </p>
            <p className="text-[11px] print:text-[10px]">NIP. {headmasterNip}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
