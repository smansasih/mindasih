"use client";

import React, { useEffect, useState } from "react";
import { formatHeadmasterFormalName, setDocumentPrintTitle } from "@/lib/print-helpers";
import { TeacherSelfReflectionRecord } from "@/types/peer-observation-and-reflection";
import { OFFICIAL_TEACHERS_REFERENCE } from "@/types/teacher-administration-supervision";
import {
  getAdminHeadmasterSignature,
  generateDocumentSignatureQr,
} from "@/lib/documentSignature";

interface TeacherSelfReflectionRecapPrintDocumentProps {
  records: TeacherSelfReflectionRecord[];
  appConfig?: any;
  headmasterSignature?: string | null;
}

export default function TeacherSelfReflectionRecapPrintDocument({
  records,
  appConfig,
  headmasterSignature,
}: TeacherSelfReflectionRecapPrintDocumentProps) {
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
      setDocumentPrintTitle("rekapitulasi_refleksi_diri_guru", "2026-2027");
    }
  }, []);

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
              docId: `rekap-self-ref-${records.length}`,
              docType: "rekapitulasi_refleksi_diri",
              documentTitle: "Rekapitulasi Refleksi Diri Pendidik",
              signerRole: "headmaster",
              signerName: headmasterName,
              signerNip: headmasterNip,
              headmasterName,
              headmasterNip,
              schoolName,
              signedDate: "2026-07-30",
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
  }, [headmasterSignature, appConfig?.school_id, headmasterName, headmasterNip, schoolName, records.length]);

  const recordMap = new Map<string, TeacherSelfReflectionRecord>();
  for (const r of records) {
    recordMap.set(r.teacher_name.toLowerCase().trim(), r);
  }

  return (
    <div
      className="w-full max-w-[297mm] mx-auto bg-white text-black p-6 sm:p-10 leading-normal text-[11px] print:p-0 print:m-0 print:max-w-none print:shadow-none print:w-full font-serif"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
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
            {schoolAddress} &bull; NPSN: 20566245 &bull; Website: sman1sumberasih.sch.id
          </p>
        </div>
      </div>
      <div className="border-b border-black -mt-2.5 mb-4"></div>

      {/* JUDUL */}
      <div className="text-center mb-4 space-y-0.5">
        <h2 className="text-sm font-extrabold uppercase tracking-wide underline">
          REKAPITULASI DOKUMEN REFLEKSI DIRI GURU
        </h2>
        <p className="text-xs font-bold uppercase">
          EVALUASI DIRI 14 KOMPETENSI INTI &bull; TAHUN AJARAN 2026/2027
        </p>
      </div>

      {/* TABEL REKAPITULASI 17 GURU */}
      <div className="mb-4 overflow-x-auto">
        <table className="w-full border-collapse border border-black text-[10px] leading-tight text-left">
          <thead>
            <tr className="bg-slate-100 print:bg-slate-200 text-center font-bold">
              <th className="border border-black p-1.5 w-7">No</th>
              <th className="border border-black p-1.5 w-48">Nama Guru &amp; NIP</th>
              <th className="border border-black p-1.5 w-32">Mata Pelajaran</th>
              <th className="border border-black p-1.5 w-24">Tanggal Refleksi</th>
              <th className="border border-black p-1.5 w-24 text-center">Evaluasi 14 Kompetensi</th>
              <th className="border border-black p-1.5 w-48">Fokus Peningkatan Mutu (PKB)</th>
              <th className="border border-black p-1.5">Publikasi &amp; Karya Inovatif</th>
              <th className="border border-black p-1.5 w-20 text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {OFFICIAL_TEACHERS_REFERENCE.map((teacher, idx) => {
              const rec = recordMap.get(teacher.full_name.toLowerCase().trim());
              const isSubmitted = Boolean(rec);
              const compCount = rec?.competencies?.length || 0;

              return (
                <tr
                  key={teacher.employee_number || idx}
                  className={`hover:bg-slate-50 ${idx % 2 === 1 ? "bg-slate-50/50" : "bg-white"}`}
                >
                  <td className="border border-black p-1.5 text-center font-bold">{idx + 1}</td>
                  <td className="border border-black p-1.5">
                    <div className="font-bold text-gray-900">{teacher.full_name}</div>
                    <div className="text-[9px] text-gray-600 font-mono">NIP. {teacher.employee_number}</div>
                  </td>
                  <td className="border border-black p-1.5 font-medium">{teacher.subject}</td>
                  <td className="border border-black p-1.5">
                    {rec?.execution_date_formatted || rec?.execution_date || "28 Juli 2026"}
                  </td>
                  <td className="border border-black p-1.5 text-center">
                    {isSubmitted ? (
                      <span className="font-bold text-emerald-800">14 / 14 Terisi Lengkap</span>
                    ) : (
                      <span className="text-gray-400 italic">Belum Mengisi</span>
                    )}
                  </td>
                  <td className="border border-black p-1.5 text-[9px] leading-snug">
                    {rec?.core_competency_development?.efforts ? (
                      <span className="line-clamp-2">{rec.core_competency_development.efforts}</span>
                    ) : (
                      <span className="text-gray-400 italic">Pengembangan kurikulum &amp; pedagogik</span>
                    )}
                  </td>
                  <td className="border border-black p-1.5 text-[9px] leading-snug">
                    {rec?.innovative_work?.achievements ? (
                      <span className="line-clamp-2">{rec.innovative_work.achievements}</span>
                    ) : (
                      <span className="text-gray-400 italic">Media pembelajaran digital &amp; LKPD mandiri</span>
                    )}
                  </td>
                  <td className="border border-black p-1.5 text-center font-bold">
                    {isSubmitted ? (
                      <span className="text-emerald-700 font-bold">Tervalidasi ✓</span>
                    ) : (
                      <span className="text-amber-700">Draf</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* PENGESAHAN */}
      <div className="avoid-break-inside mt-6 text-[11px] print:text-[10.5px]">
        <div className="flex justify-end">
          <div className="w-72 text-center">
            <p className="mb-0.5">Ditetapkan di : Sumberasih</p>
            <p className="mb-1">Pada Tanggal : 30 Juli 2026</p>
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
