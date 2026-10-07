"use client";

import React, { useEffect, useState } from "react";
import { LessonPlanAnalysis } from "@/types/lesson-plan-analysis";
import { setDocumentPrintTitle, formatPersonNameWithTitle } from "@/lib/print-helpers";
import { generateDocumentSignatureQr, getAdminHeadmasterSignature } from "@/lib/documentSignature";

interface LessonPlanPrintDocumentProps {
  data: LessonPlanAnalysis;
  headmasterSignature?: string | null;
  teacherSignature?: string | null;
  appConfig?: any;
  showSignature?: boolean;
}

export default function LessonPlanPrintDocument({
  data,
  headmasterSignature,
  teacherSignature,
  appConfig,
  showSignature = true,
}: LessonPlanPrintDocumentProps) {
  const [computedHeadmasterSignature, setComputedHeadmasterSignature] = useState<string | null>(headmasterSignature || null);
  const [computedTeacherSignature, setComputedTeacherSignature] = useState<string | null>(teacherSignature || null);

  const teacherName = formatPersonNameWithTitle(
    data.teacher_name || data.profile?.full_name || (data as any)?.profiles?.full_name || "—"
  );
  const teacherNip =
    data.profile?.employee_number ||
    (data as any)?.profiles?.employee_number ||
    (data as any)?.employee_number ||
    "—";

  const schoolName = appConfig?.school_name || "SMA NEGERI 1 SUMBERASIH";
  const schoolLogo = appConfig?.school_logo_url || appConfig?.app_logo_url || null;
  const headmasterName = formatPersonNameWithTitle(
    (appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd").replace(/MUHLAS FAUZI/g, "Muhlas Fauzi")
  );
  const headmasterNip = appConfig?.headmaster_nip || "19770214 201001 1 013";

  const rawSignedDate = (data as any)?.headmaster_reviewed_at || data.analysis_date || (data as any)?.created_at;
  const formattedDate = data.analysis_date
    ? new Date(data.analysis_date).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "—";

  useEffect(() => {
    if (typeof document !== "undefined" && teacherName && teacherName !== "—") {
      setDocumentPrintTitle("analisis_rpp_modul", teacherName);
    }
  }, [teacherName]);

  useEffect(() => {
    let isMounted = true;

    async function setupSignatures() {
      // 1. Setup Headmaster Signature (Priority: Prop -> Admin Config in DB -> Fallback Dynamic QR)
      if (headmasterSignature) {
        if (isMounted) setComputedHeadmasterSignature(headmasterSignature);
      } else {
        const adminSig = await getAdminHeadmasterSignature(appConfig?.school_id);
        if (adminSig) {
          if (isMounted) setComputedHeadmasterSignature(adminSig);
        } else if (data?.id) {
          try {
            const qr = await generateDocumentSignatureQr({
              docId: data.id,
              docType: "rpp",
              signerRole: "headmaster",
              teacherName,
              teacherNip,
              subject: data.subject,
              className: data.class_name,
              headmasterName,
              headmasterNip,
              schoolName,
              signedDate: rawSignedDate,
            });
            if (isMounted) setComputedHeadmasterSignature(qr);
          } catch (err) {
            console.warn("Failed to generate dynamic headmaster signature QR:", err);
          }
        }
      }

      // 2. Setup Teacher Signature
      if (teacherSignature) {
        if (isMounted) setComputedTeacherSignature(teacherSignature);
      } else if (data?.id) {
        try {
          const qr = await generateDocumentSignatureQr({
            docId: data.id,
            docType: "rpp",
            signerRole: "teacher",
            teacherName,
            teacherNip,
            subject: data.subject,
            className: data.class_name,
            schoolName,
            signedDate: data.analysis_date || (data as any)?.created_at,
          });
          if (isMounted) setComputedTeacherSignature(qr);
        } catch (err) {
          console.warn("Failed to generate dynamic teacher signature QR:", err);
        }
      }
    }

    setupSignatures();

    return () => {
      isMounted = false;
    };
  }, [
    data?.id,
    headmasterSignature,
    teacherSignature,
    teacherName,
    teacherNip,
    data.subject,
    data.class_name,
    headmasterName,
    headmasterNip,
    schoolName,
    rawSignedDate,
    data.analysis_date,
    appConfig?.school_id,
  ]);

  return (
    <div
      className="w-full max-w-[210mm] mx-auto bg-white text-black p-6 sm:p-10 leading-relaxed text-xs sm:text-sm print:p-0 print:m-0 print:max-w-none print:shadow-none print:w-full font-serif"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      {/* Global Print A4 & Times New Roman Typography Styling */}
      <style dangerouslySetInnerHTML={{__html: `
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
            ANALISIS RPP/MODUL AJAR
          </p>
          <h2 className="text-lg sm:text-2xl font-black uppercase tracking-wide my-0.5 text-black">
            {schoolName}
          </h2>
          <p className="text-[10px] text-gray-700">
            {appConfig?.school_address || "Jl. Raya Probolinggo - Surabaya KM. 08, Kec. Sumberasih, Kab. Probolinggo"}
          </p>
        </div>
      </div>

      {/* Identitas */}
      <div className="mb-4 print:mb-3 space-y-0.5 text-xs sm:text-sm print:text-xs">
        <div className="font-bold mb-1 uppercase text-xs tracking-wider">Identitas</div>
        <table className="w-full max-w-xl text-xs sm:text-sm print:text-xs">
          <tbody>
            <tr>
              <td className="w-56 py-0.5 font-medium">Nama Sekolah</td>
              <td className="w-4 py-0.5">:</td>
              <td className="py-0.5 font-bold uppercase">{schoolName}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium">Nama Guru Mata Pelajaran</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5 font-bold">{teacherName}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium">Mata Pelajaran</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5">{data.subject || "—"}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium">Kelas</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5">{data.class_name || "—"}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium">Tanggal Analisis</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5">{formattedDate}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Main Table */}
      <table className="w-full border-collapse border border-black text-xs sm:text-sm print:text-xs">
        <thead>
          <tr className="bg-slate-100 print:bg-transparent">
            <th className="border border-black px-2 py-1.5 w-[6%] text-center font-bold">No</th>
            <th className="border border-black px-2.5 py-1.5 w-[38%] text-center font-bold">Aspek</th>
            <th className="border border-black px-2 py-1.5 w-[12%] text-center font-bold">Ya/Tidak</th>
            <th className="border border-black px-2.5 py-1.5 w-[44%] text-center font-bold">Catatan Kritis</th>
          </tr>
        </thead>
        <tbody>
          {(data.items || []).map((item) => (
            <tr key={item.item_no} className="align-top">
              <td className="border border-black px-2 py-3 text-center font-bold">
                {item.item_no}
              </td>
              <td className="border border-black px-3 py-3 text-justify leading-snug">
                {item.aspect}
              </td>
              <td className="border border-black px-2 py-3 text-center font-bold">
                {item.choice || "—"}
              </td>
              <td className="border border-black px-3 py-3 space-y-2">
                <div>
                  <div className="font-semibold italic text-[11px] text-slate-700 print:text-black">
                    Bukti dalam Rencana Pembelajaran:
                  </div>
                  <div className="pl-2 pt-0.5 whitespace-pre-wrap min-h-[1.2rem] text-slate-900 print:text-black leading-relaxed">
                    {item.evidence ? item.evidence : "—"}
                  </div>
                </div>

                <div className="pt-1.5 border-t border-dashed border-slate-300 print:border-black">
                  <div className="font-semibold italic text-[11px] text-slate-700 print:text-black">
                    Catatan kritis:
                  </div>
                  <div className="pl-2 pt-0.5 whitespace-pre-wrap min-h-[1.2rem] text-slate-900 print:text-black leading-relaxed">
                    {item.critical_notes || "—"}
                  </div>
                </div>

                <div className="pt-1.5 border-t border-dashed border-slate-300 print:border-black">
                  <div className="font-semibold italic text-[11px] text-slate-700 print:text-black">
                    Saran Perbaikan:
                  </div>
                  <div className="pl-2 pt-0.5 whitespace-pre-wrap min-h-[1.2rem] text-slate-900 print:text-black leading-relaxed">
                    {item.improvement_suggestion || "—"}
                  </div>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Headmaster General Notes */}
      {/* Headmaster General Notes */}
      {(() => {
        let displayNotes = data.headmaster_notes;
        if (displayNotes && displayNotes.trim().startsWith("{")) {
          try {
            const parsed = JSON.parse(displayNotes);
            displayNotes = parsed.general_notes || "";
          } catch (e) {}
        }
        if (!displayNotes) return null;
        return (
          <div className="mt-6 p-4 border border-black rounded-lg bg-slate-50 print:bg-transparent break-inside-avoid">
            <div className="font-bold text-xs mb-1">Kesimpulan & Catatan Kepala Sekolah:</div>
            <p className="text-xs whitespace-pre-wrap leading-relaxed">{displayNotes}</p>
          </div>
        );
      })()}

      {/* Signature Section */}
      {showSignature && (
        <div className="mt-8 mb-6 break-inside-avoid">
          <div className="flex justify-between items-start text-xs sm:text-sm px-8 sm:px-12">
            {/* Kolom Kiri: Guru Mata Pelajaran */}
            <div className="text-center w-64">
              <div className="mb-2 font-medium">Guru Mata Pelajaran,</div>
              <div className="h-20 flex items-center justify-center my-1">
                {computedTeacherSignature || teacherSignature ? (
                  <img
                    src={computedTeacherSignature || teacherSignature || ""}
                    alt="Tanda Tangan / Barcode Guru"
                    className="max-h-20 max-w-full object-contain"
                  />
                ) : (
                  <div className="h-20"></div>
                )}
              </div>
              <div className="font-bold underline">{teacherName}</div>
              <div className="text-xs text-slate-700">NIP. {teacherNip}</div>
            </div>

            {/* Kolom Kanan: Kepala Sekolah */}
            <div className="text-center w-64">
              <div className="mb-2 font-medium">Kepala Sekolah,</div>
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
              <div className="font-bold underline">{headmasterName}</div>
              <div className="text-xs text-slate-700">NIP. {headmasterNip}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
