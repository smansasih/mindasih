"use client";

import React, { useEffect, useState } from "react";
import { setDocumentPrintTitle, formatPersonNameWithTitle } from "@/lib/print-helpers";
import { generateDocumentSignatureQr, getAdminHeadmasterSignature } from "@/lib/documentSignature";
import {
  calculateUniversalAnalysis,
  UNIVERSAL_QUESTIONS_META,
  UniversalAnalysisResult,
} from "@/lib/universal-scoring";

export interface UniversalMindsetPrintData {
  respondentName: string;
  respondentIdNumber?: string;
  role: string;
  schoolName?: string;
  instrumentTitle?: string;
  fillDate?: string;
  answers: { order_number: number; score_value: number }[];
}

interface UniversalMindsetPrintDocumentProps {
  data: UniversalMindsetPrintData;
  headmasterSignature?: string | null;
  respondentSignature?: string | null;
  appConfig?: any;
  showSignature?: boolean;
}

export default function UniversalMindsetPrintDocument({
  data,
  headmasterSignature,
  respondentSignature,
  appConfig,
  showSignature = true,
}: UniversalMindsetPrintDocumentProps) {
  const [computedHeadmasterSignature, setComputedHeadmasterSignature] = useState<string | null>(headmasterSignature || null);
  const [computedRespondentSignature, setComputedRespondentSignature] = useState<string | null>(respondentSignature || null);

  const respondentName = formatPersonNameWithTitle(data.respondentName || "—");
  const respondentId = data.respondentIdNumber || "—";
  const roleName = data.role || "Warga Sekolah";
  const schoolName = appConfig?.school_name || data.schoolName || "SMA NEGERI 1 SUMBERASIH";
  const schoolLogo = appConfig?.school_logo_url || appConfig?.app_logo_url || null;
  const headmasterName = formatPersonNameWithTitle(
    (appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd").replace(/MUHLAS FAUZI/g, "Muhlas Fauzi")
  );
  const headmasterNip = appConfig?.headmaster_nip || "19770214 201001 1 013";

  const formattedDate = data.fillDate
    ? new Date(data.fillDate).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });

  const analysis: UniversalAnalysisResult | null = calculateUniversalAnalysis(data.answers);

  const answerMap: Record<number, number> = {};
  (data.answers || []).forEach((a) => {
    answerMap[a.order_number] = a.score_value;
  });

  useEffect(() => {
    if (typeof document !== "undefined" && respondentName && respondentName !== "—") {
      setDocumentPrintTitle("pola_pikir_warga_sekolah", respondentName);
    }
  }, [respondentName]);

  useEffect(() => {
    let isMounted = true;
    const docId = data.respondentIdNumber || "MINDSET";
    const docTitle = data.instrumentTitle || "Instrumen Pola Pikir & Budaya Bertumbuh Warga Sekolah";

    async function loadSignatures() {
      // 1. Headmaster Signature (Priority: Prop -> Admin Settings DB -> Dynamic QR)
      if (headmasterSignature) {
        if (isMounted) setComputedHeadmasterSignature(headmasterSignature);
      } else {
        const adminSig = await getAdminHeadmasterSignature(appConfig?.school_id);
        if (adminSig) {
          if (isMounted) setComputedHeadmasterSignature(adminSig);
        } else {
          try {
            const hmQr = await generateDocumentSignatureQr({
              docId,
              docType: "mindset",
              documentTitle: docTitle,
              signerRole: "headmaster",
              teacherName: respondentName,
              teacherNip: respondentId,
              headmasterName,
              headmasterNip,
              schoolName,
              signedDate: data.fillDate || new Date(),
            });
            if (isMounted) setComputedHeadmasterSignature(hmQr);
          } catch (err) {
            console.warn("Failed to generate dynamic headmaster signature:", err);
          }
        }
      }

      // 2. Respondent Signature
      if (respondentSignature) {
        if (isMounted) setComputedRespondentSignature(respondentSignature);
      } else {
        try {
          const respQr = await generateDocumentSignatureQr({
            docId,
            docType: "mindset",
            documentTitle: docTitle,
            signerRole: "respondent",
            signerName: respondentName,
            signerNip: respondentId,
            signerPosition: roleName,
            teacherName: respondentName,
            teacherNip: respondentId,
            schoolName,
            signedDate: data.fillDate || new Date(),
          });
          if (isMounted) setComputedRespondentSignature(respQr);
        } catch (err) {
          console.warn("Failed to generate dynamic respondent signature:", err);
        }
      }
    }

    loadSignatures();

    return () => {
      isMounted = false;
    };
  }, [
    data.respondentIdNumber,
    data.instrumentTitle,
    data.fillDate,
    respondentName,
    respondentId,
    roleName,
    headmasterName,
    headmasterNip,
    schoolName,
    headmasterSignature,
    respondentSignature,
    appConfig?.school_id,
  ]);

  return (
    <div
      className="w-full max-w-[210mm] mx-auto bg-white text-black p-6 sm:p-10 leading-relaxed text-xs sm:text-sm print:p-0 print:m-0 print:max-w-none print:shadow-none print:w-full font-serif"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      {/* Global Print A4 & Times New Roman Typography Styling */}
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
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          th, td {
            word-wrap: break-word !important;
            overflow-wrap: break-word !important;
          }
          .no-break {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
      `,
        }}
      />

      {/* KOP RESMI SEKOLAH */}
      <div className="border-b-2 border-black pb-3 mb-5 text-center relative flex items-center justify-center min-h-[75px]">
        {schoolLogo && (
          <img
            src={schoolLogo}
            alt="Logo Sekolah"
            className="absolute left-0 top-0 w-16 h-16 object-contain"
          />
        )}
        <div className="px-16 w-full">
          <p className="text-xs tracking-wider uppercase font-bold text-gray-800">
            {data.instrumentTitle || "INSTRUMEN POLA PIKIR & BUDAYA BERTUMBUH"}
          </p>
          <h2 className="text-lg sm:text-2xl font-black uppercase tracking-wide my-0.5">
            {schoolName}
          </h2>
          <p className="text-[10px] text-gray-700 italic">
            {appConfig?.school_address || "Jl. Raya Probolinggo - Surabaya KM. 08, Kec. Sumberasih, Kab. Probolinggo"}
          </p>
        </div>
      </div>

      {/* JUDUL INSTRUMEN */}
      <div className="text-center mb-5">
        <h1 className="text-sm font-bold uppercase underline tracking-wide">
          INSTRUMEN POLA PIKIR & BUDAYA BERTUMBUH WARGA SEKOLAH
        </h1>
        <p className="text-[11px] font-semibold text-gray-800 mt-1">
          Pemetaan 10 Butir Aspek Universal Ekosistem Pendidikan
        </p>
      </div>

      {/* TABEL IDENTITAS */}
      <div className="mb-4">
        <table className="w-full text-xs" style={{ borderCollapse: "collapse" }}>
          <tbody>
            <tr>
              <td className="py-0.5 font-bold w-[28%]">Nama Satuan Pendidikan</td>
              <td className="py-0.5 w-[2%]">:</td>
              <td className="py-0.5 w-[70%] font-semibold">{schoolName}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-bold">Nama Responden</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5 font-semibold uppercase">{respondentName}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-bold">Nomor Induk (NIP/NISN)</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5">{respondentId}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-bold">Peran / Status Warga Sekolah</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5 font-semibold">{roleName}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-bold">Tanggal Pengisian</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5">{formattedDate}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* PETUNJUK PENGISIAN */}
      <div className="mb-3 p-2 bg-gray-50 border border-gray-300 text-[10.5px] leading-snug">
        <strong className="block mb-0.5">Keterangan Skala Respon:</strong>
        <span>
          <strong>1</strong> = Sangat Tidak Setuju (STS) &nbsp;|&nbsp;
          <strong>2</strong> = Tidak Setuju (TS) &nbsp;|&nbsp;
          <strong>3</strong> = Setuju (S) &nbsp;|&nbsp;
          <strong>4</strong> = Sangat Setuju (SS)
        </span>
      </div>

      {/* TABEL 10 BUTIR PERNYATAAN */}
      <div className="mb-5">
        <table
          className="w-full text-[11px] border border-black"
          style={{ borderCollapse: "collapse" }}
        >
          <thead>
            <tr className="bg-gray-100 border-b border-black text-center font-bold">
              <th className="p-1.5 border-r border-black w-[6%]">No</th>
              <th className="p-1.5 border-r border-black w-[62%] text-left">
                Dimensi & Butir Pernyataan Sikap
              </th>
              <th className="p-1.5 border-r border-black w-[7%]">STS<br/><span className="text-[9px] font-normal">(1)</span></th>
              <th className="p-1.5 border-r border-black w-[7%]">TS<br/><span className="text-[9px] font-normal">(2)</span></th>
              <th className="p-1.5 border-r border-black w-[7%]">S<br/><span className="text-[9px] font-normal">(3)</span></th>
              <th className="p-1.5 border-r border-black w-[7%]">SS<br/><span className="text-[9px] font-normal">(4)</span></th>
              <th className="p-1.5 w-[8%]">Skor</th>
            </tr>
          </thead>
          <tbody>
            {UNIVERSAL_QUESTIONS_META.map((q) => {
              const val = answerMap[q.order_number] || 0;
              return (
                <tr
                  key={q.order_number}
                  className="border-b border-black hover:bg-gray-50/50"
                >
                  <td className="p-1.5 border-r border-black text-center align-top font-bold">
                    {q.order_number}
                  </td>
                  <td className="p-1.5 border-r border-black align-top">
                    <span className="text-[9.5px] font-bold text-gray-700 block uppercase mb-0.5">
                      [{q.dimensionName}]
                    </span>
                    <p className="leading-snug text-[11px] text-gray-900">{q.text}</p>
                  </td>
                  <td className="p-1.5 border-r border-black text-center align-middle font-bold text-xs">
                    {val === 1 ? "✓" : ""}
                  </td>
                  <td className="p-1.5 border-r border-black text-center align-middle font-bold text-xs">
                    {val === 2 ? "✓" : ""}
                  </td>
                  <td className="p-1.5 border-r border-black text-center align-middle font-bold text-xs">
                    {val === 3 ? "✓" : ""}
                  </td>
                  <td className="p-1.5 border-r border-black text-center align-middle font-bold text-xs">
                    {val === 4 ? "✓" : ""}
                  </td>
                  <td className="p-1.5 text-center align-middle font-bold text-xs bg-gray-50">
                    {val > 0 ? val : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-gray-100 font-bold border-t-2 border-black text-xs">
              <td colSpan={6} className="p-2 text-right border-r border-black">
                TOTAL SKOR PEROLEHAN (MAKSIMAL 40):
              </td>
              <td className="p-2 text-center text-sm">
                {analysis?.totalScore || 0}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* HASIL ANALISIS & REKAPITULASI DIMENSI */}
      <div className="no-break border-2 border-black p-3.5 mb-5 bg-white text-xs">
        <h3 className="font-bold uppercase text-[11.5px] border-b border-black pb-1.5 mb-2.5 flex items-center justify-between">
          <span>REKAPITULASI & ANALISIS INDEKS BUDAYA BERTUMBUH</span>
          <span className="text-sm font-black">
            {analysis?.percentage || 0}% ({analysis?.categoryCode || "—"})
          </span>
        </h3>

        <div className="grid grid-cols-2 gap-4 mb-3">
          <div className="p-2 bg-gray-50 border border-gray-300">
            <span className="text-[10px] uppercase font-bold text-gray-600 block">
              Kategori & Predikat Pola Pikir:
            </span>
            <strong className="text-xs font-bold text-black block mt-0.5">
              {analysis?.category || "—"}
            </strong>
          </div>
          <div className="p-2 bg-gray-50 border border-gray-300">
            <span className="text-[10px] uppercase font-bold text-gray-600 block">
              Interpretasi Global:
            </span>
            <p className="text-[10.5px] leading-tight text-gray-800 mt-0.5">
              {analysis?.description || "—"}
            </p>
          </div>
        </div>

        {/* Breakdown 3 Dimensi Inti */}
        <div className="mb-3">
          <strong className="text-[11px] block uppercase mb-1">
            Capaian per Dimensi Inti:
          </strong>
          <table
            className="w-full text-[10.5px] border border-black"
            style={{ borderCollapse: "collapse" }}
          >
            <thead>
              <tr className="bg-gray-100 border-b border-black text-center font-bold">
                <th className="p-1 border-r border-black w-[35%] text-left">
                  Dimensi Pola Pikir
                </th>
                <th className="p-1 border-r border-black w-[15%]">Butir Soal</th>
                <th className="p-1 border-r border-black w-[15%]">Skor / Maks</th>
                <th className="p-1 border-r border-black w-[15%]">Indeks (%)</th>
                <th className="p-1 w-[20%]">Status Capaian</th>
              </tr>
            </thead>
            <tbody>
              {(analysis?.dimensions || []).map((dim) => (
                <tr key={dim.key} className="border-b border-black">
                  <td className="p-1 border-r border-black font-semibold">
                    {dim.name}
                  </td>
                  <td className="p-1 border-r border-black text-center">
                    {dim.questions.join(", ")}
                  </td>
                  <td className="p-1 border-r border-black text-center font-bold">
                    {dim.score} / {dim.maxScore}
                  </td>
                  <td className="p-1 border-r border-black text-center font-bold">
                    {dim.percentage}%
                  </td>
                  <td className="p-1 text-center font-semibold">{dim.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Rekomendasi */}
        <div className="p-2 bg-gray-50 border border-gray-300">
          <strong className="text-[10.5px] uppercase font-bold text-gray-700 block mb-1">
            Rekomendasi Tindak Lanjut & Penguatan Budaya Belajar:
          </strong>
          <ul className="list-disc pl-4 space-y-0.5 text-[10px] text-gray-800 leading-snug">
            {(analysis?.recommendations || []).map((rec, i) => (
              <li key={i}>{rec}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* TANDA TANGAN PENGESAHAN */}
      {showSignature && (
        <div className="no-break mt-6">
          <table className="w-full text-xs" style={{ borderCollapse: "collapse" }}>
            <tbody>
              <tr>
                <td className="w-1/2 text-center align-top">
                  <p className="font-bold">Responden,</p>
                  <div className="h-16 flex items-center justify-center my-1 relative">
                    {computedRespondentSignature || respondentSignature ? (
                      <img
                        src={computedRespondentSignature || respondentSignature || ""}
                        alt="Tanda Tangan / Barcode Responden"
                        className="max-h-16 max-w-[140px] object-contain"
                      />
                    ) : (
                      <span className="text-[10px] text-gray-400 italic">
                        [Tanda Tangan Digital / Asli]
                      </span>
                    )}
                  </div>
                  <p className="font-bold underline uppercase">{respondentName}</p>
                  <p className="text-[11px]">NIP/NISN: {respondentId}</p>
                </td>
                <td className="w-1/2 text-center align-top">
                  <p className="font-bold">Kepala Sekolah,</p>
                  <div className="h-16 flex items-center justify-center my-1 relative">
                    {computedHeadmasterSignature || headmasterSignature ? (
                      <img
                        src={computedHeadmasterSignature || headmasterSignature || ""}
                        alt="Tanda Tangan Kepala Sekolah"
                        className="max-h-16 max-w-[140px] object-contain"
                      />
                    ) : (
                      <span className="text-[10px] text-gray-400 italic">
                        [Tanda Tangan Resmi]
                      </span>
                    )}
                  </div>
                  <p className="font-bold underline uppercase">{headmasterName}</p>
                  <p className="text-[11px]">NIP. {headmasterNip}</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
