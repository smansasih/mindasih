"use client";

import React, { useEffect, useState } from "react";
import { formatHeadmasterFormalName, setDocumentPrintTitle } from "@/lib/print-helpers";
import {
  TeacherAdminSupervisionScheduleItem,
  OFFICIAL_TEACHER_ADMIN_SCHEDULES,
} from "@/types/teacher-administration-supervision";
import {
  getAdminHeadmasterSignature,
  generateDocumentSignatureQr,
} from "@/lib/documentSignature";

interface TeacherAdminSupervisionSchedulePrintDocumentProps {
  schedules?: TeacherAdminSupervisionScheduleItem[];
  appConfig?: any;
  academicYear?: string;
  semester?: string;
  headmasterSignature?: string | null;
}

export default function TeacherAdminSupervisionSchedulePrintDocument({
  schedules = OFFICIAL_TEACHER_ADMIN_SCHEDULES,
  appConfig,
  academicYear = "2026/2027",
  semester = "Ganjil",
  headmasterSignature,
}: TeacherAdminSupervisionSchedulePrintDocumentProps) {
  const [computedHeadmasterSignature, setComputedHeadmasterSignature] = useState<string | null>(
    headmasterSignature || null
  );

  const schoolName = appConfig?.school_name || "SMA NEGERI 1 SUMBERASIH";
  const schoolLogo = appConfig?.school_logo_url || appConfig?.app_logo_url || null;
  const schoolAddress =
    appConfig?.school_address ||
    "Jl. Raya Probolinggo - Surabaya KM. 08, Kec. Sumberasih, Kab. Probolinggo";
  const headmasterName = formatHeadmasterFormalName(
    appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd"
  );
  const headmasterNip = appConfig?.headmaster_nip || "19770214 201001 1 013";

  useEffect(() => {
    if (typeof document !== "undefined") {
      setDocumentPrintTitle("jadwal_supervisi_administrasi_guru", academicYear.replace(/\//g, "-"));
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
              docId: `jadwal-tas-${schedules.length}`,
              docType: "jadwal_supervisi_administrasi",
              documentTitle: "Jadwal Resmi Supervisi Administrasi Guru",
              signerRole: "headmaster",
              signerName: headmasterName,
              signerNip: headmasterNip,
              headmasterName,
              headmasterNip,
              schoolName,
              signedDate: "2026-07-15",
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
    schedules.length,
  ]);

  return (
    <div
      className="w-full max-w-[297mm] mx-auto bg-white text-black p-6 sm:p-10 leading-normal text-[11px] print:p-0 print:m-0 print:max-w-none print:shadow-none print:w-full font-serif"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      {/* Global Print Isolation Styles */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          @page {
            size: A4 landscape;
            margin: 10mm 15mm 10mm 15mm;
          }
          html, body {
            background: white !important;
            color: black !important;
            font-family: 'Times New Roman', Times, serif !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .avoid-break-inside {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
        }
      `,
        }}
      />

      {/* KOP RESMI SEKOLAH */}
      <div className="border-b-[3px] border-black pb-2 mb-3 text-center relative flex items-center justify-center min-h-[75px]">
        {schoolLogo && (
          <img
            src={schoolLogo}
            alt="Logo Sekolah"
            className="absolute left-1 top-0 w-16 h-16 object-contain"
          />
        )}
        <div className="w-full px-20 text-center">
          <p className="text-[12px] font-bold uppercase tracking-wider text-black">
            PEMERINTAH PROVINSI JAWA TIMUR &bull; DINAS PENDIDIKAN
          </p>
          <h1 className="text-xl font-black uppercase tracking-wide text-black leading-tight my-0.5">
            {schoolName}
          </h1>
          <p className="text-[10px] text-gray-800 leading-tight">
            {schoolAddress} &bull; NPSN: 20566245 &bull; Website Resmi: sman1sumberasih.sch.id
          </p>
        </div>
      </div>
      <div className="border-b border-black -mt-2.5 mb-4"></div>

      {/* JUDUL DOKUMEN JADWAL */}
      <div className="text-center mb-4 space-y-0.5">
        <h2 className="text-sm font-extrabold uppercase tracking-wide underline">
          JADWAL PELAKSANAAN SUPERVISI ADMINISTRASI GURU
        </h2>
        <p className="text-xs font-bold uppercase">
          SEMESTER {semester.toUpperCase()} TAHUN AJARAN {academicYear}
        </p>
        <p className="text-[10px] text-gray-600 italic">
          Periode Pelaksanaan: 15 Juli 2026 s/d 28 Juli 2026 (Hari Kerja: Senin s/d Jumat &bull; Libur Sabtu &amp; Minggu Dihindari Sepenuhnya)
        </p>
      </div>

      {/* KETERANGAN KETENTUAN SUPERVISI */}
      <div className="mb-3 p-2 bg-slate-50 border border-black text-[9.5px] rounded-sm space-y-0.5 avoid-break-inside">
        <div className="font-bold text-gray-900">Petunjuk Pelaksanaan Supervisi Administrasi Guru:</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 text-gray-700 leading-relaxed">
          <div>
            1. Jadwal telah diatur sistematis agar <strong>tidak berbenturan</strong> antar pendidik.
            <br />
            2. Hari Sabtu dan Minggu adalah <strong>hari libur kedinasan</strong> dan tidak ada kegiatan supervisi.
          </div>
          <div>
            3. Guru hadir di Ruang Kepala Sekolah sesuai jam sesi dengan membawa dokumen ajar lengkap.
            <br />
            4. Instrumen mencakup Administrasi Pembelajaran (12 komponen), Telaah ATP, dan Pelaksanaan Pembelajaran.
          </div>
        </div>
      </div>

      {/* TABEL JADWAL SUPERVISI 17 GURU */}
      <div className="mb-4 overflow-x-auto">
        <table className="w-full border-collapse border border-black text-[10px] leading-tight text-left">
          <thead>
            <tr className="bg-slate-100 print:bg-slate-200 text-center font-bold">
              <th className="border border-black p-1.5 w-7">No</th>
              <th className="border border-black p-1.5 w-32">Hari / Tanggal</th>
              <th className="border border-black p-1.5 w-28">Waktu / Sesi</th>
              <th className="border border-black p-1.5 w-44">Nama Guru &amp; NIP</th>
              <th className="border border-black p-1.5 w-28">Mata Pelajaran</th>
              <th className="border border-black p-1.5 w-12 text-center">Kelas</th>
              <th className="border border-black p-1.5 w-28">Ruang / Tempat</th>
              <th className="border border-black p-1.5">Fokus Pemeriksaan Administrasi</th>
              <th className="border border-black p-1.5 w-28">Supervisor</th>
            </tr>
          </thead>
          <tbody>
            {schedules.map((item, idx) => (
              <tr
                key={item.id || idx}
                className={`hover:bg-slate-50 ${idx % 2 === 1 ? "bg-slate-50/50" : "bg-white"}`}
              >
                <td className="border border-black p-1.5 text-center font-bold">{idx + 1}</td>
                <td className="border border-black p-1.5 font-bold">
                  {item.date_formatted}
                </td>
                <td className="border border-black p-1.5 text-center">
                  <div className="font-bold">{item.time_slot}</div>
                  <div className="text-[9px] text-gray-600">{item.session_name}</div>
                </td>
                <td className="border border-black p-1.5">
                  <div className="font-bold text-gray-900">{item.teacher_name}</div>
                  <div className="text-[9px] text-gray-600 font-mono">NIP. {item.teacher_nip}</div>
                </td>
                <td className="border border-black p-1.5 font-medium">{item.subject}</td>
                <td className="border border-black p-1.5 text-center font-bold">{item.class_name}</td>
                <td className="border border-black p-1.5 text-gray-800">{item.room || "Ruang Kepala Sekolah"}</td>
                <td className="border border-black p-1.5 text-[9px] leading-snug">{item.focus_area}</td>
                <td className="border border-black p-1.5 text-[9px]">
                  <div className="font-semibold">{item.supervisor_name}</div>
                  <div className="text-[8.5px] text-gray-500 font-mono">Kepala Sekolah</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* CATATAN PENUTUP & PENGESAHAN */}
      <div className="avoid-break-inside mt-6 text-[11px] print:text-[10.5px]">
        <div className="flex justify-between items-start">
          <div className="w-1/2 text-[9.5px] text-gray-700 leading-relaxed pr-6">
            <p className="font-bold text-black mb-1">Catatan Pelaksanaan:</p>
            <p>
              &bull; Jadwal berlaku efektif sejak tanggal ditetapkan dan wajib ditaati oleh seluruh dewan guru.
            </p>
            <p>
              &bull; Perubahan jadwal hanya dapat dilakukan melalui koordinasi langsung dengan Kepala Sekolah.
            </p>
            <p>
              &bull; Hasil supervisi akan dibukukan dalam Laporan Rekapitulasi Tahunan Satuan Pendidikan.
            </p>
          </div>

          <div className="w-1/2 text-center">
            <p className="mb-0.5">Ditetapkan di : Sumberasih</p>
            <p className="mb-1">Pada Tanggal : 15 Juli 2026</p>
            <p className="font-bold">Kepala SMA Negeri 1 Sumberasih,</p>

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

            <p className="font-bold underline uppercase text-xs">{headmasterName}</p>
            <p className="text-[10px]">NIP. {headmasterNip}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
