"use client";

import React, { useEffect, useState } from "react";
import { LessonPlanAnalysis } from "@/types/lesson-plan-analysis";
import { setDocumentPrintTitle, formatPersonNameWithTitle } from "@/lib/print-helpers";
import { generateDocumentSignatureQr, getAdminHeadmasterSignature } from "@/lib/documentSignature";

interface LessonPlanLandscapePrintDocumentProps {
  data: LessonPlanAnalysis;
  headmasterSignature?: string | null;
  teacherSignature?: string | null;
  appConfig?: any;
  showSignature?: boolean;
}

export default function LessonPlanLandscapePrintDocument({
  data,
  headmasterSignature,
  teacherSignature,
  appConfig,
  showSignature = true,
}: LessonPlanLandscapePrintDocumentProps) {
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
  const schoolLogo = appConfig?.school_logo_url;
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

  let i2Data: any = { scores: {}, comments: {}, general_notes: "" };
  if (data?.headmaster_notes) {
    try {
      i2Data = typeof data.headmaster_notes === "string" ? JSON.parse(data.headmaster_notes) : data.headmaster_notes;
    } catch (e) {
      i2Data = { scores: {}, comments: {}, general_notes: "" };
    }
  }

  const renderCheck = (itemNo: number, scoreVal: number) => {
    return i2Data.scores[itemNo] === scoreVal ? <div className="text-center font-bold text-[16px]">✓</div> : null;
  };
  const renderComment = (itemNo: number) => {
    return <div className="text-xs whitespace-pre-wrap">{i2Data.comments[itemNo] || ""}</div>;
  };

  useEffect(() => {
    if (typeof document !== "undefined" && teacherName && teacherName !== "—") {
      setDocumentPrintTitle("skor_telaah_rpp_modul", teacherName);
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
              docType: "rpp_landscape",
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
            docType: "rpp_landscape",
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
      className="w-full max-w-[297mm] mx-auto bg-white text-black leading-snug text-[13px] print:p-0 print:m-0 print:max-w-none print:shadow-none print:w-full font-sans"
      style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
    >
      {/* Global Print A4 Landscape Styling */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          @page {
            size: A4 landscape;
            margin: 10mm 15mm 10mm 15mm;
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
            font-family: Arial, Helvetica, sans-serif !important;
          }
          body, html, #printable-area, .printable-document, table, th, td, p, h1, h2, h3, span, div {
            font-family: Arial, Helvetica, sans-serif !important;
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
          td, th {
            word-break: break-word !important;
            overflow-wrap: break-word !important;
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
            SKOR TELAAH RPP/MODUL AJAR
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
      <div className="mb-3 space-y-0.5 text-[13px]">
        <div className="font-bold">Identitas</div>
        <table className="w-full max-w-xl text-[13px]">
          <tbody>
            <tr>
              <td className="w-36 py-0.5">Nama Sekolah</td>
              <td className="w-3 py-0.5">:</td>
              <td className="py-0.5">{schoolName}</td>
            </tr>
            <tr>
              <td className="py-0.5">Nama Pendidik</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5">{teacherName}</td>
            </tr>
            <tr>
              <td className="py-0.5">Mata Pelajaran</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5">{data.subject || "—"}</td>
            </tr>
            <tr>
              <td className="py-0.5">Kelas</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5">{data.class_name || "—"}</td>
            </tr>
            <tr>
              <td className="py-0.5">Tanggal Analisis</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5">{formattedDate}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Main Table */}
      <table className="w-full border-collapse border border-black text-[13px] mb-4">
        <thead>
          <tr>
            <th rowSpan={2} className="border border-black bg-[#fae3d9] px-2 py-1.5 w-[4%] text-center font-bold">No</th>
            <th rowSpan={2} className="border border-black bg-[#fae3d9] px-2 py-1.5 w-[50%] text-center font-bold">Aspek yang diamati</th>
            <th colSpan={5} className="border border-black bg-[#fae3d9] px-2 py-1 text-center font-bold">Skala</th>
            <th rowSpan={2} className="border border-black bg-[#fae3d9] px-2 py-1.5 w-[31%] text-center font-bold">Komentar Kritis</th>
          </tr>
          <tr>
            <th className="border border-black bg-[#fae3d9] w-[3%] text-center font-bold py-1">0</th>
            <th className="border border-black bg-[#fae3d9] w-[3%] text-center font-bold py-1">1</th>
            <th className="border border-black bg-[#fae3d9] w-[3%] text-center font-bold py-1">2</th>
            <th className="border border-black bg-[#fae3d9] w-[3%] text-center font-bold py-1">3</th>
            <th className="border border-black bg-[#fae3d9] w-[3%] text-center font-bold py-1">4</th>
          </tr>
        </thead>
        <tbody>
          {/* Keselarasan 8 DPL */}
          <tr>
            <td colSpan={8} className="border border-black bg-gray-300 font-bold px-2 py-1">Keselarasan 8 DPL</td>
          </tr>
          <tr>
            <td className="border border-black text-center px-1 py-1 align-top">1</td>
            <td className="border border-black px-2 py-1 align-top">Tujuan pembelajaran, langkah pembelajaran, dan asesmen pembelajaran sudah mengarah pada pencapaian Dimensi Profil Lulusan</td>
            <td className="border border-black align-top">{renderCheck(1, 0)}</td>
            <td className="border border-black align-top">{renderCheck(1, 1)}</td>
            <td className="border border-black align-top">{renderCheck(1, 2)}</td>
            <td className="border border-black align-top">{renderCheck(1, 3)}</td>
            <td className="border border-black align-top">{renderCheck(1, 4)}</td>
            <td className="border border-black px-2 py-1 align-top">{renderComment(1)}</td>
          </tr>

          {/* Kerangka Pembelajaran */}
          <tr>
            <td colSpan={8} className="border border-black bg-gray-300 font-bold px-2 py-1">Kerangka Pembelajaran</td>
          </tr>
          <tr>
            <td className="border border-black text-center px-1 py-1 align-top">2</td>
            <td className="border border-black px-2 py-1 align-top">Praktik pedagogis yang dituliskan sudah tergambar pada langkah pembelajaran dan/atau asesmen pembelajaran</td>
            <td className="border border-black align-top">{renderCheck(1, 0)}</td><td className="border border-black align-top">{renderCheck(1, 1)}</td><td className="border border-black align-top">{renderCheck(1, 2)}</td><td className="border border-black align-top">{renderCheck(1, 3)}</td><td className="border border-black align-top">{renderCheck(1, 4)}</td>
            <td className="border border-black px-2 py-1 align-top">{renderComment(1)}</td>
          </tr>
          <tr>
            <td className="border border-black text-center px-1 py-1 align-top">3</td>
            <td className="border border-black px-2 py-1 align-top">Lingkungan belajar yang dituliskan sudah tergambar pada langkah pembelajaran dan/atau asesmen pembelajaran</td>
            <td className="border border-black align-top">{renderCheck(3, 0)}</td><td className="border border-black align-top">{renderCheck(3, 1)}</td><td className="border border-black align-top">{renderCheck(3, 2)}</td><td className="border border-black align-top">{renderCheck(3, 3)}</td><td className="border border-black align-top">{renderCheck(3, 4)}</td>
            <td className="border border-black px-2 py-1 align-top">{renderComment(3)}</td>
          </tr>
          <tr>
            <td className="border border-black text-center px-1 py-1 align-top">4</td>
            <td className="border border-black px-2 py-1 align-top">Kemitraan pembelajaran yang dituliskan sudah tergambar pada langkah pembelajaran dan/atau asesmen pembelajaran</td>
            <td className="border border-black align-top">{renderCheck(4, 0)}</td><td className="border border-black align-top">{renderCheck(4, 1)}</td><td className="border border-black align-top">{renderCheck(4, 2)}</td><td className="border border-black align-top">{renderCheck(4, 3)}</td><td className="border border-black align-top">{renderCheck(4, 4)}</td>
            <td className="border border-black px-2 py-1 align-top">{renderComment(4)}</td>
          </tr>
          <tr>
            <td className="border border-black text-center px-1 py-1 align-top">5</td>
            <td className="border border-black px-2 py-1 align-top">Pemanfaatan digital yang dituliskan sudah tergambar pada langkah pembelajaran dan/atau asesmen pembelajaran</td>
            <td className="border border-black align-top">{renderCheck(5, 0)}</td><td className="border border-black align-top">{renderCheck(5, 1)}</td><td className="border border-black align-top">{renderCheck(5, 2)}</td><td className="border border-black align-top">{renderCheck(5, 3)}</td><td className="border border-black align-top">{renderCheck(5, 4)}</td>
            <td className="border border-black px-2 py-1 align-top">{renderComment(5)}</td>
          </tr>

          {/* Langkah Pembelajaran (Pengalaman Belajar) */}
          <tr>
            <td colSpan={8} className="border border-black bg-gray-300 font-bold px-2 py-1">Langkah Pembelajaran (Pengalaman Belajar)</td>
          </tr>
          <tr>
            <td className="border border-black text-center px-1 py-1 align-top">6</td>
            <td className="border border-black px-2 py-1 align-top">
              Langkah pembelajaran dapat memfasilitasi murid untuk merasakan pengalaman belajar MEMAHAMI (terlibat aktif mengonstruksi pengetahuan agar dapat memahami secara mendalam konsep atau materi dari berbagai sumber dan konteks).
              <div className="mt-1 space-y-0.5">
                <div>- Menghubungkan pengetahuan baru dengan pengetahuan sebelumnya</div>
                <div>- Menstimulasi proses berpikir murid</div>
                <div>- Menghubungkan dengan konteks nyata dan/atau kehidupan sehari-hari</div>
                <div>- Memberikan kebebasan eksploratif dan kolaboratif</div>
                <div>- Menanamkan nilai-nilai moral dan etika dan nilai positif lainnya</div>
                <div>- Mengaitkan pembelajaran dengan pembentukan karakter murid</div>
              </div>
            </td>
            <td className="border border-black align-top">{renderCheck(6, 0)}</td><td className="border border-black align-top">{renderCheck(6, 1)}</td><td className="border border-black align-top">{renderCheck(6, 2)}</td><td className="border border-black align-top">{renderCheck(6, 3)}</td><td className="border border-black align-top">{renderCheck(6, 4)}</td>
            <td className="border border-black px-2 py-1 align-top">{renderComment(6)}</td>
          </tr>
          <tr>
            <td className="border border-black text-center px-1 py-1 align-top"></td>
            <td className="border border-black px-2 py-1 align-top">
              Langkah pembelajaran dapat memfasilitasi murid untuk merasakan pengalaman belajar MENGAPLIKASI (mengaplikasi pemahaman secara kontekstual dalam kehidupan nyata sebagai bagian dari pendalaman pengetahuan)
              <div className="mt-1 space-y-0.5">
                <div>- Menghubungkan konsep baru dengan pengetahuan sebelumnya.</div>
                <div>- Menerapkan pengetahuan ke dalam situasi nyata atau bidang lain.</div>
                <div>- Mengembangkan pemahaman dengan eksplorasi lebih lanjut.</div>
                <div>- Berpikir Kritis dan mencari solusi inovatif berdasarkan pengetahuan yang ada.</div>
              </div>
            </td>
            <td className="border border-black align-top">{renderCheck(7, 0)}</td><td className="border border-black align-top">{renderCheck(7, 1)}</td><td className="border border-black align-top">{renderCheck(7, 2)}</td><td className="border border-black align-top">{renderCheck(7, 3)}</td><td className="border border-black align-top">{renderCheck(7, 4)}</td>
            <td className="border border-black px-2 py-1 align-top">{renderComment(7)}</td>
          </tr>
          <tr>
            <td className="border border-black text-center px-1 py-1 align-top">7</td>
            <td className="border border-black px-2 py-1 align-top">
              Langkah pembelajaran dapat memfasilitasi murid untuk merasakan pengalaman belajar MEREFLEKSI (mengevaluasi dan memaknai proses serta hasil dari tindakan atau praktik nyata yang telah mereka lakukan dan menentukan tindaklanjut ke depan; serta mengelola proses belajarnya secara mandiri).
              <div className="mt-1 space-y-0.5">
                <div>- Memotivasi diri sendiri untuk terus belajar bagaimana cara belajar</div>
                <div>- Refleksi terhadap pencapaian tujuan pembelajaran (evaluasi diri)</div>
                <div>- Menerapkan strategi berpikir</div>
                <div>- Memiliki kemampuan metakognisi (meregulasi diri dalam pembelajaran)</div>
                <div>- Meregulasi emosi dalam pembelajaran</div>
              </div>
            </td>
            <td className="border border-black align-top">{renderCheck(8, 0)}</td><td className="border border-black align-top">{renderCheck(8, 1)}</td><td className="border border-black align-top">{renderCheck(8, 2)}</td><td className="border border-black align-top">{renderCheck(8, 3)}</td><td className="border border-black align-top">{renderCheck(8, 4)}</td>
            <td className="border border-black px-2 py-1 align-top">{renderComment(8)}</td>
          </tr>
          <tr>
            <td className="border border-black text-center px-1 py-1 align-top">8</td>
            <td className="border border-black px-2 py-1 align-top">Langkah perencanaan pembelajaran dapat memfasilitasi tindakan saling MEMULIAKAN antara pendidik-Murid, Murid-pendidik, Murid-Murid yang tercermin dalam bahasa verbal dan nonverbal</td>
            <td className="border border-black align-top">{renderCheck(9, 0)}</td><td className="border border-black align-top">{renderCheck(9, 1)}</td><td className="border border-black align-top">{renderCheck(9, 2)}</td><td className="border border-black align-top">{renderCheck(9, 3)}</td><td className="border border-black align-top">{renderCheck(9, 4)}</td>
            <td className="border border-black px-2 py-1 align-top">{renderComment(9)}</td>
          </tr>
          <tr>
            <td className="border border-black text-center px-1 py-1 align-top">9</td>
            <td className="border border-black px-2 py-1 align-top"><strong>Prinsip pembelajaran</strong> mendalam berupa berkesadaran, bermakna, dan/atau menggembirakan sudah tergambar pada setiap pengalaman belajar di langkah pembelajaran</td>
            <td className="border border-black align-top">{renderCheck(10, 0)}</td><td className="border border-black align-top">{renderCheck(10, 1)}</td><td className="border border-black align-top">{renderCheck(10, 2)}</td><td className="border border-black align-top">{renderCheck(10, 3)}</td><td className="border border-black align-top">{renderCheck(10, 4)}</td>
            <td className="border border-black px-2 py-1 align-top">{renderComment(10)}</td>
          </tr>
          <tr>
            <td className="border border-black text-center px-1 py-1 align-top">10</td>
            <td className="border border-black px-2 py-1 align-top">Perencanaan pembelajaran sudah mengakomodir pengalaman belajar yang sesuai dengan karakteristik peserta didik</td>
            <td className="border border-black align-top">{renderCheck(11, 0)}</td><td className="border border-black align-top">{renderCheck(11, 1)}</td><td className="border border-black align-top">{renderCheck(11, 2)}</td><td className="border border-black align-top">{renderCheck(11, 3)}</td><td className="border border-black align-top">{renderCheck(11, 4)}</td>
            <td className="border border-black px-2 py-1 align-top">{renderComment(11)}</td>
          </tr>

          {/* Footer Rows */}
          <tr>
            <td className="border border-black bg-gray-300 px-1 py-1.5"></td>
            <td className="border border-black bg-gray-300"></td>
            <td className="border border-black bg-gray-300"></td><td className="border border-black bg-gray-300"></td><td className="border border-black bg-gray-300"></td><td className="border border-black bg-gray-300"></td><td className="border border-black bg-gray-300"></td>
            <td className="border border-black bg-gray-300"></td>
          </tr>
          <tr>
            <td className="border border-black bg-white"></td>
            <td className="border border-black px-2 py-1.5 text-center font-bold">JUMLAH</td>
            <td className="border border-black font-bold text-center align-middle">
              {Object.values(i2Data.scores || {}).filter(s => s === 0).length > 0 ? Object.values(i2Data.scores || {}).filter(s => s === 0).length * 0 : ""}
            </td>
            <td className="border border-black font-bold text-center align-middle">
              {Object.values(i2Data.scores || {}).filter(s => s === 1).length > 0 ? Object.values(i2Data.scores || {}).filter(s => s === 1).length * 1 : ""}
            </td>
            <td className="border border-black font-bold text-center align-middle">
              {Object.values(i2Data.scores || {}).filter(s => s === 2).length > 0 ? Object.values(i2Data.scores || {}).filter(s => s === 2).length * 2 : ""}
            </td>
            <td className="border border-black font-bold text-center align-middle">
              {Object.values(i2Data.scores || {}).filter(s => s === 3).length > 0 ? Object.values(i2Data.scores || {}).filter(s => s === 3).length * 3 : ""}
            </td>
            <td className="border border-black font-bold text-center align-middle">
              {Object.values(i2Data.scores || {}).filter(s => s === 4).length > 0 ? Object.values(i2Data.scores || {}).filter(s => s === 4).length * 4 : ""}
            </td>
            <td className="border border-black bg-white"></td>
          </tr>
          <tr>
            <td className="border border-black bg-white"></td>
            <td className="border border-black px-2 py-1.5 text-center font-bold">JUMLAH KESELURUHAN</td>
            <td colSpan={5} className="border border-black bg-[#dbeafe] text-center font-black text-lg align-middle">
              {Object.keys(i2Data.scores || {}).length > 0 ? String(Object.values(i2Data.scores || {}).reduce((a: any, b: any) => Number(a) + Number(b), 0)) : ""}
            </td>
            <td className="border border-black bg-white"></td>
          </tr>
        </tbody>
      </table>

      {/* Kesimpulan & Rekomendasi — auto-generated from score */}
      {(() => {
        const hasScores = Object.keys(i2Data.scores || {}).length > 0;
        if (!hasScores) {
          return (
            <div className="mb-6">
              <div className="font-bold mb-1 text-[13px]">Kesimpulan:</div>
              <div className="w-full border-b-[1.5px] border-dotted border-black mt-4"></div>
              <div className="w-full border-b-[1.5px] border-dotted border-black mt-4"></div>
              <div className="w-full border-b-[1.5px] border-dotted border-black mt-4"></div>
            </div>
          );
        }

        const totalScore = Number(Object.values(i2Data.scores).reduce((a: any, b: any) => Number(a) + Number(b), 0));
        const maxScore = 44;
        const percentage = ((totalScore / maxScore) * 100).toFixed(1);

        let category = "Kurang";
        let kesimpulan = `Berdasarkan hasil telaah dokumen perencanaan pembelajaran, diperoleh skor ${totalScore} dari skor maksimum 44 (${percentage}%) dengan kategori Kurang. Dokumen perencanaan pembelajaran belum memenuhi sebagian besar indikator yang ditelaah. Keselarasan tujuan pembelajaran dengan Dimensi Profil Lulusan, praktik pedagogis, pengalaman belajar, asesmen, serta prinsip pembelajaran mendalam masih belum tergambar secara memadai. Perlu dilakukan revisi secara menyeluruh terhadap dokumen perencanaan pembelajaran agar sesuai dengan ketentuan yang berlaku.`;
        let rekomendasi = `Guru disarankan menyusun kembali perencanaan pembelajaran dengan memperhatikan keterpaduan tujuan pembelajaran, langkah pembelajaran, asesmen, serta karakteristik peserta didik. Kepala sekolah dapat memberikan pendampingan melalui supervisi akademik dan pembinaan secara berkelanjutan.`;

        if (totalScore >= 12 && totalScore <= 22) {
          category = "Cukup";
          kesimpulan = `Berdasarkan hasil telaah dokumen perencanaan pembelajaran, diperoleh skor ${totalScore} dari skor maksimum 44 (${percentage}%) dengan kategori Cukup. Dokumen perencanaan pembelajaran telah memuat beberapa komponen utama, namun masih terdapat beberapa indikator yang belum tergambar secara optimal. Perlu penyempurnaan pada aspek pengalaman belajar, pembelajaran mendalam, pemanfaatan teknologi digital, serta pengakomodasian karakteristik peserta didik agar kualitas perencanaan pembelajaran meningkat.`;
          rekomendasi = `Guru disarankan melakukan perbaikan pada komponen yang belum optimal dengan mengembangkan langkah pembelajaran yang lebih kontekstual, aktif, reflektif, dan berpusat pada peserta didik.`;
        } else if (totalScore >= 23 && totalScore <= 33) {
          category = "Baik";
          kesimpulan = `Berdasarkan hasil telaah dokumen perencanaan pembelajaran, diperoleh skor ${totalScore} dari skor maksimum 44 (${percentage}%) dengan kategori Baik. Dokumen perencanaan pembelajaran telah memenuhi sebagian besar indikator yang ditelaah. Keselarasan tujuan pembelajaran, langkah pembelajaran, asesmen, serta pengalaman belajar telah dirancang dengan baik. Meskipun demikian, masih terdapat beberapa aspek yang dapat disempurnakan agar pembelajaran menjadi lebih mendalam, bermakna, dan mengakomodasi kebutuhan belajar peserta didik secara lebih optimal.`;
          rekomendasi = `Guru disarankan mempertahankan kualitas perencanaan pembelajaran serta meningkatkan inovasi dalam penerapan pembelajaran mendalam, diferensiasi pembelajaran, dan pemanfaatan teknologi digital.`;
        } else if (totalScore >= 34) {
          category = "Sangat Baik";
          kesimpulan = `Berdasarkan hasil telaah dokumen perencanaan pembelajaran, diperoleh skor ${totalScore} dari skor maksimum 44 (${percentage}%) dengan kategori Sangat Baik. Dokumen perencanaan pembelajaran telah memenuhi hampir seluruh indikator yang ditelaah. Tujuan pembelajaran, langkah pembelajaran, asesmen, praktik pedagogis, pengalaman belajar, pembelajaran mendalam, serta pengakomodasian karakteristik peserta didik telah dirancang secara sistematis, terpadu, dan sesuai dengan prinsip pembelajaran yang berpusat pada peserta didik. Dokumen ini layak dijadikan contoh praktik baik dalam penyusunan perencanaan pembelajaran.`;
          rekomendasi = `Guru diharapkan mempertahankan kualitas perencanaan pembelajaran, terus melakukan inovasi sesuai perkembangan kebijakan pendidikan, serta berbagi praktik baik melalui kegiatan komunitas belajar, supervisi akademik, atau forum MGMP.`;
        }

        return (
          <div className="mb-4 space-y-3">
            <div className="flex items-center gap-3 text-[13px]">
              <span className="font-bold">Kategori:</span>
              <span className={`font-black px-3 py-0.5 rounded border text-[13px] ${
                category === 'Sangat Baik' ? 'bg-green-50 border-green-400 text-green-800' :
                category === 'Baik' ? 'bg-blue-50 border-blue-400 text-blue-800' :
                category === 'Cukup' ? 'bg-amber-50 border-amber-400 text-amber-800' :
                'bg-red-50 border-red-400 text-red-800'
              }`}>{category} ({totalScore}/{maxScore} = {percentage}%)</span>
            </div>
            <div className="text-[13px]">
              <div className="font-bold mb-1">Kesimpulan:</div>
              <div className="leading-relaxed text-justify">{kesimpulan}</div>
            </div>
            {(() => {
              let cleanNotes = i2Data.general_notes || "";
              // Remove any duplicate "Berdasarkan hasil telaah..." or "Rekomendasi:..." if present in raw string
              if (cleanNotes.includes("Berdasarkan hasil telaah")) {
                cleanNotes = cleanNotes.split("Berdasarkan hasil telaah")[0].trim();
              }
              if (cleanNotes.includes("Rekomendasi:")) {
                cleanNotes = cleanNotes.split("Rekomendasi:")[0].trim();
              }
              if (!cleanNotes) return null;
              return (
                <div className="text-[13px]">
                  <div className="font-bold mb-1">Catatan Kepala Sekolah:</div>
                  <div className="leading-relaxed text-justify whitespace-pre-wrap">{cleanNotes}</div>
                </div>
              );
            })()}
          </div>
        );
      })()}

      {/* Signatures */}
      {showSignature && (
        <div className="mt-8 mb-8 break-inside-avoid">
          <div className="flex justify-between items-start text-[13px] px-12">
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
              <div>NIP. {teacherNip}</div>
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
              <div>NIP. {headmasterNip}</div>
            </div>
          </div>
        </div>
      )}

      {/* Keterangan */}
      <div className="text-[11px] leading-tight mt-auto italic pb-4">
        <div><span className="font-bold not-italic">Keterangan :</span></div>
        <div>Skala yang digunakan dalam menelaah: 0 = tidak ada, 1 = sangat kurang, 2 = kurang, 3 = baik, 4 = sangat baik.</div>
        <div>Rentang Kategori berdasarkan jumlah total skor keseluruhan: 0–11 (Kurang), 12–22 (Cukup), 23–33 (Baik), 34–44 (Sangat Baik)</div>
      </div>
    </div>
  );
}
