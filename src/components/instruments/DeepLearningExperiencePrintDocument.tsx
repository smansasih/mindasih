"use client";

import React, { useEffect, useState } from "react";
import { ClassroomObservation } from "@/types/classroom-observation";
import { setDocumentPrintTitle, formatPersonNameWithTitle } from "@/lib/print-helpers";
import { generateDocumentSignatureQr, getAdminHeadmasterSignature } from "@/lib/documentSignature";

interface DeepLearningExperiencePrintDocumentProps {
  data: ClassroomObservation;
  headmasterSignature?: string | null;
  teacherSignature?: string | null;
  appConfig?: any;
  showSignature?: boolean;
}

export default function DeepLearningExperiencePrintDocument({
  data,
  headmasterSignature,
  teacherSignature,
  appConfig,
  showSignature = true,
}: DeepLearningExperiencePrintDocumentProps) {
  const [computedHeadmasterSignature, setComputedHeadmasterSignature] = useState<string | null>(headmasterSignature || null);
  const [computedTeacherSignature, setComputedTeacherSignature] = useState<string | null>(teacherSignature || null);

  const teacherName = formatPersonNameWithTitle(
    data.teacher_name ||
    data.teacher_profile?.full_name ||
    (data as any)?.profile?.full_name ||
    "—"
  );

  const teacherNip =
    data.teacher_profile?.employee_number ||
    (data as any)?.profile?.employee_number ||
    (data as any)?.employee_number ||
    "—";

  const schoolName = appConfig?.school_name || "SMA NEGERI 1 SUMBERASIH";
  const schoolLogo = appConfig?.school_logo_url || appConfig?.app_logo_url || null;
  const headmasterName = formatPersonNameWithTitle(
    (appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd").replace(/MUHLAS FAUZI/g, "Muhlas Fauzi")
  );
  const headmasterNip = appConfig?.headmaster_nip || "19770214 201001 1 013";

  const rawSignedDate = (data as any)?.headmaster_reviewed_at || data.observation_date || (data as any)?.created_at;
  const formattedDate = data.observation_date
    ? new Date(data.observation_date).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "—";

  useEffect(() => {
    if (typeof document !== "undefined" && teacherName && teacherName !== "—") {
      setDocumentPrintTitle("pengalaman_belajar", teacherName);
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
              docType: "experience",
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
            docType: "experience",
            signerRole: "teacher",
            teacherName,
            teacherNip,
            subject: data.subject,
            className: data.class_name,
            schoolName,
            signedDate: data.observation_date || (data as any)?.created_at,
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
    data.observation_date,
    appConfig?.school_id,
  ]);

  const experiences = data.experience_data || {};
  const memahami = experiences.memahami;
  const mengaplikasi = experiences.mengaplikasi;
  const merefleksi = experiences.merefleksi;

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
          }
          col.col-no, th.col-no, td.col-no {
            width: 5% !important;
            max-width: 38px !important;
            text-align: center !important;
            padding-left: 2px !important;
            padding-right: 2px !important;
          }
          tr {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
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
            PENGALAMAN BELAJAR PEMBELAJARAN MENDALAM
          </p>
          <h2 className="text-lg sm:text-2xl font-black uppercase tracking-wide my-0.5 text-black">
            {schoolName}
          </h2>
          <p className="text-[10px] text-gray-700">
            {appConfig?.school_address || "Jl. Raya Probolinggo - Surabaya KM. 08, Kec. Sumberasih, Kab. Probolinggo"}
          </p>
        </div>
      </div>

      {/* IDENTITAS */}
      <div className="mb-6 space-y-1 text-xs sm:text-sm">
        <div className="font-bold mb-1">Identitas</div>
        <table className="w-full max-w-lg border-collapse">
          <tbody>
            <tr>
              <td className="w-48 py-0.5 font-medium">Nama Sekolah</td>
              <td className="w-4 py-0.5">:</td>
              <td className="py-0.5 font-semibold">{schoolName}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium">Nama Guru Mata Pelajaran</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5 font-semibold">{teacherName}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium">Mata Pelajaran</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5 font-semibold">{data.subject || "—"}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium">Kelas</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5 font-semibold">{data.class_name || "—"}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium">Tanggal Observasi</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5 font-semibold">{formattedDate}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* SECTION 1: PENGALAMAN BELAJAR: MEMAHAMI */}
      {memahami && (
        <div className="mb-5">
          <div className="font-bold text-xs sm:text-sm mb-1 uppercase tracking-wide">
            Pengalaman belajar: Memahami
          </div>
          <table className="w-full border-collapse border border-black text-xs table-fixed">
            <colgroup>
              <col style={{ width: "5%" }} className="w-[5%] col-no" />
              <col style={{ width: "47.5%" }} className="w-[47.5%]" />
              <col style={{ width: "47.5%" }} className="w-[47.5%]" />
            </colgroup>
            <thead>
              <tr className="bg-slate-100 print:bg-transparent border-b border-black break-inside-avoid">
                <th colSpan={3} className="border border-black p-2 text-left font-semibold italic text-slate-800 print:text-black">
                  <span className="font-bold not-italic mr-1">Pertanyaan Penting:</span>
                  {memahami.question}
                </th>
              </tr>
              <tr className="bg-slate-200 text-center font-bold break-inside-avoid">
                <th className="border border-black p-2 text-center font-bold col-no" style={{ width: "5%" }}>No</th>
                <th className="border border-black p-2 text-center font-bold" style={{ width: "47.5%" }}>Indikator Memahami</th>
                <th className="border border-black p-2 text-center font-bold" style={{ width: "47.5%" }}>Contoh Kegiatan (Tindakan &amp; Perkataan Guru)</th>
              </tr>
            </thead>
            <tbody>
              {memahami.items.map((item) => (
                <tr key={item.item_no} className="align-top break-inside-avoid">
                  <td className="border border-black p-2 text-center font-bold col-no" style={{ width: "5%" }}>
                    {item.item_no}
                  </td>
                  <td className="border border-black p-2 text-justify leading-snug" style={{ width: "47.5%" }}>
                    {item.indicator}
                  </td>
                  <td className="border border-black p-2 space-y-1.5 leading-relaxed" style={{ width: "47.5%" }}>
                    <div>
                      <span className="font-bold text-[11px] block">Tindakan guru:</span>
                      <p className="whitespace-pre-wrap">{item.teacher_actions || "—"}</p>
                    </div>
                    <div className="pt-1 border-t border-dotted border-slate-300 print:border-black">
                      <span className="font-bold text-[11px] block">Perkataan guru:</span>
                      <p className="whitespace-pre-wrap italic">{item.teacher_words ? `"${item.teacher_words}"` : "—"}</p>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* SECTION 2: PENGALAMAN BELAJAR: MENGAPLIKASI */}
      {mengaplikasi && (
        <div className="mb-5">
          <div className="font-bold text-xs sm:text-sm mb-1 uppercase tracking-wide">
            Pengalaman belajar: Mengaplikasi
          </div>
          <table className="w-full border-collapse border border-black text-xs table-fixed">
            <colgroup>
              <col style={{ width: "5%" }} className="w-[5%] col-no" />
              <col style={{ width: "47.5%" }} className="w-[47.5%]" />
              <col style={{ width: "47.5%" }} className="w-[47.5%]" />
            </colgroup>
            <thead>
              <tr className="bg-slate-100 print:bg-transparent border-b border-black break-inside-avoid">
                <th colSpan={3} className="border border-black p-2 text-left font-semibold italic text-slate-800 print:text-black">
                  <span className="font-bold not-italic mr-1">Pertanyaan Penting:</span>
                  {mengaplikasi.question}
                </th>
              </tr>
              <tr className="bg-slate-200 text-center font-bold break-inside-avoid">
                <th className="border border-black p-2 text-center font-bold col-no" style={{ width: "5%" }}>No</th>
                <th className="border border-black p-2 text-center font-bold" style={{ width: "47.5%" }}>Indikator Mengaplikasi</th>
                <th className="border border-black p-2 text-center font-bold" style={{ width: "47.5%" }}>Contoh Kegiatan (Tindakan &amp; Perkataan Guru)</th>
              </tr>
            </thead>
            <tbody>
              {mengaplikasi.items.map((item) => (
                <tr key={item.item_no} className="align-top break-inside-avoid">
                  <td className="border border-black p-2 text-center font-bold col-no" style={{ width: "5%" }}>
                    {item.item_no}
                  </td>
                  <td className="border border-black p-2 text-justify leading-snug" style={{ width: "47.5%" }}>
                    {item.indicator}
                  </td>
                  <td className="border border-black p-2 space-y-1.5 leading-relaxed" style={{ width: "47.5%" }}>
                    <div>
                      <span className="font-bold text-[11px] block">Tindakan guru:</span>
                      <p className="whitespace-pre-wrap">{item.teacher_actions || "—"}</p>
                    </div>
                    <div className="pt-1 border-t border-dotted border-slate-300 print:border-black">
                      <span className="font-bold text-[11px] block">Perkataan guru:</span>
                      <p className="whitespace-pre-wrap italic">{item.teacher_words ? `"${item.teacher_words}"` : "—"}</p>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* SECTION 3: PENGALAMAN BELAJAR: MEREFLEKSI */}
      {merefleksi && (
        <div className="mb-5">
          <div className="font-bold text-xs sm:text-sm mb-1 uppercase tracking-wide">
            Pengalaman belajar: Merefleksi
          </div>
          <table className="w-full border-collapse border border-black text-xs table-fixed">
            <colgroup>
              <col style={{ width: "5%" }} className="w-[5%] col-no" />
              <col style={{ width: "47.5%" }} className="w-[47.5%]" />
              <col style={{ width: "47.5%" }} className="w-[47.5%]" />
            </colgroup>
            <thead>
              <tr className="bg-slate-100 print:bg-transparent border-b border-black break-inside-avoid">
                <th colSpan={3} className="border border-black p-2 text-left font-semibold italic text-slate-800 print:text-black">
                  <span className="font-bold not-italic mr-1">Pertanyaan Penting:</span>
                  {merefleksi.question}
                </th>
              </tr>
              <tr className="bg-slate-200 text-center font-bold break-inside-avoid">
                <th className="border border-black p-2 text-center font-bold col-no" style={{ width: "5%" }}>No</th>
                <th className="border border-black p-2 text-center font-bold" style={{ width: "47.5%" }}>Indikator Merefleksi</th>
                <th className="border border-black p-2 text-center font-bold" style={{ width: "47.5%" }}>Contoh Kegiatan (Tindakan &amp; Perkataan Guru)</th>
              </tr>
            </thead>
            <tbody>
              {merefleksi.items.map((item) => (
                <tr key={item.item_no} className="align-top break-inside-avoid">
                  <td className="border border-black p-2 text-center font-bold col-no" style={{ width: "5%" }}>
                    {item.item_no}
                  </td>
                  <td className="border border-black p-2 text-justify leading-snug" style={{ width: "47.5%" }}>
                    {item.indicator}
                  </td>
                  <td className="border border-black p-2 space-y-1.5 leading-relaxed" style={{ width: "47.5%" }}>
                    <div>
                      <span className="font-bold text-[11px] block">Tindakan guru:</span>
                      <p className="whitespace-pre-wrap">{item.teacher_actions || "—"}</p>
                    </div>
                    <div className="pt-1 border-t border-dotted border-slate-300 print:border-black">
                      <span className="font-bold text-[11px] block">Perkataan guru:</span>
                      <p className="whitespace-pre-wrap italic">{item.teacher_words ? `"${item.teacher_words}"` : "—"}</p>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* KESIMPULAN & CATATAN KEPALA SEKOLAH */}
      {data.experience_notes && (
        <div className="mt-4 p-3.5 border border-black rounded text-xs page-break-inside-avoid">
          <div className="font-bold mb-1">
            Kesimpulan & Catatan Kepala Sekolah:
          </div>
          <p className="whitespace-pre-wrap leading-relaxed text-justify text-slate-900">
            {data.experience_notes}
          </p>
        </div>
      )}

      {/* PENGESAHAN / TANDA TANGAN */}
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
