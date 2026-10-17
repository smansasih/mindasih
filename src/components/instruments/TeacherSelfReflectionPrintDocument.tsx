"use client";

import React, { useEffect, useState } from "react";
import { formatHeadmasterFormalName, setDocumentPrintTitle } from "@/lib/print-helpers";
import { TeacherSelfReflectionRecord } from "@/types/peer-observation-and-reflection";
import {
  getAdminHeadmasterSignature,
  getTeacherSignature,
  generateDocumentSignatureQr,
} from "@/lib/documentSignature";

interface TeacherSelfReflectionPrintDocumentProps {
  record: TeacherSelfReflectionRecord;
  appConfig?: any;
  headmasterSignature?: string | null;
  teacherSignature?: string | null;
}

export default function TeacherSelfReflectionPrintDocument({
  record,
  appConfig,
  headmasterSignature,
  teacherSignature,
}: TeacherSelfReflectionPrintDocumentProps) {
  const [computedHeadmasterSignature, setComputedHeadmasterSignature] = useState<string | null>(
    headmasterSignature || null
  );
  const [computedTeacherSignature, setComputedTeacherSignature] = useState<string | null>(
    teacherSignature || null
  );

  const schoolName = appConfig?.school_name || record.school_name || "SMA NEGERI 1 SUMBERASIH";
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
      const sanitizedName = (record.teacher_name || "guru").replace(/\s+/g, "_");
      setDocumentPrintTitle("refleksi_diri_guru", sanitizedName);
    }
  }, [record.teacher_name]);

  // Load / Compute Headmaster & Teacher Digital Signatures & Barcodes
  useEffect(() => {
    let isMounted = true;

    async function loadSignatures() {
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
              docId: `self-ref-${record.id || "doc"}`,
              docType: "refleksi_diri_guru",
              documentTitle: "Dokumen Refleksi Diri Guru",
              signerRole: "headmaster",
              signerName: headmasterName,
              signerNip: headmasterNip,
              headmasterName,
              headmasterNip,
              teacherName: record.teacher_name,
              teacherNip: record.teacher_nip,
              subject: record.subject,
              schoolName,
              signedDate: record.execution_date || "2026-07-28",
            });
            if (isMounted) setComputedHeadmasterSignature(qr);
          } catch (err) {
            console.warn("Failed to generate headmaster signature QR:", err);
          }
        }
      }

      // 2. Teacher Signature & Barcode
      if (teacherSignature) {
        if (isMounted) setComputedTeacherSignature(teacherSignature);
      } else {
        const existingTeacherSig = await getTeacherSignature(
          record.teacher_id,
          record.teacher_name,
          record.teacher_nip
        );
        if (existingTeacherSig) {
          if (isMounted) setComputedTeacherSignature(existingTeacherSig);
        } else {
          try {
            const qrTeacher = await generateDocumentSignatureQr({
              docId: `teacher-ref-${record.id || "doc"}`,
              docType: "refleksi_diri_guru",
              documentTitle: "Dokumen Refleksi Diri Guru",
              signerRole: "teacher",
              signerName: record.teacher_name,
              signerNip: record.teacher_nip,
              signerPosition: "Guru Mata Pelajaran",
              teacherName: record.teacher_name,
              teacherNip: record.teacher_nip,
              subject: record.subject,
              headmasterName,
              headmasterNip,
              schoolName,
              signedDate: record.execution_date || "2026-07-28",
            });
            if (isMounted) setComputedTeacherSignature(qrTeacher);
          } catch (err) {
            console.warn("Failed to generate teacher signature QR:", err);
          }
        }
      }
    }

    loadSignatures();

    return () => {
      isMounted = false;
    };
  }, [
    headmasterSignature,
    teacherSignature,
    appConfig?.school_id,
    headmasterName,
    headmasterNip,
    schoolName,
    record.id,
    record.execution_date,
    record.teacher_name,
    record.teacher_nip,
    record.teacher_id,
    record.subject,
  ]);

  const pedagogikItems = record.competencies.filter((c) => c.domain === "PEDAGOGIK");
  const kepribadianItems = record.competencies.filter((c) => c.domain === "KEPRIBADIAN");
  const sosialItems = record.competencies.filter((c) => c.domain === "SOSIAL");
  const profesionalItems = record.competencies.filter((c) => c.domain === "PROFESIONAL");

  return (
    <div
      className="w-full max-w-[210mm] mx-auto bg-white text-black p-8 sm:p-12 leading-normal text-[11px] print:p-0 print:m-0 print:max-w-none print:shadow-none print:w-full font-serif"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      {/* Global Print Isolation Styles */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          @page {
            size: A4 portrait;
            margin: 12mm 15mm 12mm 15mm;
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
          .page-break {
            page-break-before: always;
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
        <div className="w-full px-16 text-center">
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

      {/* JUDUL DOKUMEN */}
      <div className="text-center mb-4 space-y-0.5">
        <h2 className="text-sm font-extrabold uppercase tracking-wide underline">
          REFLEKSI DIRI GURU
        </h2>
        <p className="text-xs font-bold uppercase tracking-wider text-gray-700">
          EVALUASI DIRI KOMPETENSI &amp; PENGEMBANGAN KEPROFESIAN BERKELANJUTAN
        </p>
      </div>

      {/* IDENTITAS GURU */}
      <div className="mb-4 text-[11px] leading-relaxed">
        <table className="w-full border-none">
          <tbody>
            <tr>
              <td className="w-44 py-0.5 font-medium">Nama Sekolah</td>
              <td className="w-4 py-0.5">:</td>
              <td className="py-0.5 font-bold">{schoolName}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium">Nama Guru</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5 font-bold">
                {record.teacher_name}{" "}
                {record.teacher_nip && record.teacher_nip !== "-" && (
                  <span className="font-normal text-[10px] text-gray-700">
                    (NIP. {record.teacher_nip})
                  </span>
                )}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium">Mata Pelajaran / Materi</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5">{record.subject}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium">Tanggal Pelaksanaan</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5">{record.execution_date_formatted || record.execution_date}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* BAGIAN I: EVALUASI DIRI 14 KOMPETENSI INTI */}
      <div className="mb-5">
        <h3 className="font-bold text-xs mb-2 border-b border-black pb-1 uppercase tracking-wide">
          I. EVALUASI DIRI TERHADAP 14 KOMPETENSI INTI
        </h3>

        {/* 1. PEDAGOGIK */}
        <div className="mb-3">
          <div className="bg-slate-100 font-bold px-2 py-1 border border-black text-[10.5px]">
            PEDAGOGIK
          </div>
          <table className="w-full border-collapse border border-black text-[10px] leading-tight">
            <thead>
              <tr className="bg-slate-50 text-center font-bold">
                <th className="border border-black p-1.5 w-8">No</th>
                <th className="border border-black p-1.5 w-60">Kompetensi Inti</th>
                <th className="border border-black p-1.5">Evaluasi Diri Terhadap Evaluasi Terkait</th>
              </tr>
            </thead>
            <tbody>
              {pedagogikItems.map((item) => (
                <tr key={`ped-${item.item_no}`}>
                  <td className="border border-black p-1.5 text-center font-bold">{item.item_no}</td>
                  <td className="border border-black p-1.5 font-medium">{item.competency}</td>
                  <td className="border border-black p-1.5 text-[9.5px] leading-snug">{item.self_evaluation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 2. KEPRIBADIAN */}
        <div className="mb-3">
          <div className="bg-slate-100 font-bold px-2 py-1 border border-black text-[10.5px]">
            KEPRIBADIAN
          </div>
          <table className="w-full border-collapse border border-black text-[10px] leading-tight">
            <thead>
              <tr className="bg-slate-50 text-center font-bold">
                <th className="border border-black p-1.5 w-8">No</th>
                <th className="border border-black p-1.5 w-60">Kompetensi Inti</th>
                <th className="border border-black p-1.5">Evaluasi Diri Terhadap Evaluasi Terkait</th>
              </tr>
            </thead>
            <tbody>
              {kepribadianItems.map((item) => (
                <tr key={`kep-${item.item_no}`}>
                  <td className="border border-black p-1.5 text-center font-bold">{item.item_no}</td>
                  <td className="border border-black p-1.5 font-medium">{item.competency}</td>
                  <td className="border border-black p-1.5 text-[9.5px] leading-snug">{item.self_evaluation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 3. SOSIAL */}
        <div className="mb-3">
          <div className="bg-slate-100 font-bold px-2 py-1 border border-black text-[10.5px]">
            SOSIAL
          </div>
          <table className="w-full border-collapse border border-black text-[10px] leading-tight">
            <thead>
              <tr className="bg-slate-50 text-center font-bold">
                <th className="border border-black p-1.5 w-8">No</th>
                <th className="border border-black p-1.5 w-60">Kompetensi Inti</th>
                <th className="border border-black p-1.5">Evaluasi Diri Terhadap Evaluasi Terkait</th>
              </tr>
            </thead>
            <tbody>
              {sosialItems.map((item) => (
                <tr key={`sos-${item.item_no}`}>
                  <td className="border border-black p-1.5 text-center font-bold">{item.item_no}</td>
                  <td className="border border-black p-1.5 font-medium">{item.competency}</td>
                  <td className="border border-black p-1.5 text-[9.5px] leading-snug">{item.self_evaluation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 4. PROFESIONAL */}
        <div className="mb-3">
          <div className="bg-slate-100 font-bold px-2 py-1 border border-black text-[10.5px]">
            PROFESIONAL
          </div>
          <table className="w-full border-collapse border border-black text-[10px] leading-tight">
            <thead>
              <tr className="bg-slate-50 text-center font-bold">
                <th className="border border-black p-1.5 w-8">No</th>
                <th className="border border-black p-1.5 w-60">Kompetensi Inti</th>
                <th className="border border-black p-1.5">Evaluasi Diri Terhadap Evaluasi Terkait</th>
              </tr>
            </thead>
            <tbody>
              {profesionalItems.map((item) => (
                <tr key={`prof-${item.item_no}`}>
                  <td className="border border-black p-1.5 text-center font-bold">{item.item_no}</td>
                  <td className="border border-black p-1.5 font-medium">{item.competency}</td>
                  <td className="border border-black p-1.5 text-[9.5px] leading-snug">{item.self_evaluation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* BAGIAN II: PEMENUHAN & PENINGKATAN KOMPETENSI INTI */}
      <div className="mb-4">
        <h3 className="font-bold text-xs mb-2 border-b border-black pb-1 uppercase tracking-wide">
          II. BERBAGAI HAL TERKAIT DENGAN PEMENUHAN DAN PENINGKATAN KOMPETENSI INTI TERSEBUT
        </h3>
        <table className="w-full border-collapse border border-black text-[10px] leading-tight">
          <tbody>
            <tr>
              <td className="border border-black p-1.5 w-8 text-center font-bold align-top">1</td>
              <td className="border border-black p-1.5 w-72 font-medium align-top">
                Usaha–usaha yang telah saya lakukan untuk memenuhi dan mengembangkan ke–14 Kompetensi Inti
              </td>
              <td className="border border-black p-1.5 text-[9.5px] leading-snug align-top">
                {record.core_competency_development?.efforts}
              </td>
            </tr>
            <tr>
              <td className="border border-black p-1.5 text-center font-bold align-top">2</td>
              <td className="border border-black p-1.5 font-medium align-top">
                Kendala yang saya hadapi dalam memenuhi dan mengembangkan kompetensi inti tersebut
              </td>
              <td className="border border-black p-1.5 text-[9.5px] leading-snug align-top">
                {record.core_competency_development?.challenges}
              </td>
            </tr>
            <tr>
              <td className="border border-black p-1.5 text-center font-bold align-top">3</td>
              <td className="border border-black p-1.5 font-medium align-top">
                Keberhasilan yang saya capai setelah mengikuti pengembangan keprofesian berkelanjutan untuk memenuhi dan mengembangkan kompetensi inti
              </td>
              <td className="border border-black p-1.5 text-[9.5px] leading-snug align-top">
                {record.core_competency_development?.achievements}
              </td>
            </tr>
            <tr>
              <td className="border border-black p-1.5 text-center font-bold align-top">4</td>
              <td className="border border-black p-1.5 font-medium align-top">
                Pengembangan keprofesian berkelanjutan yang masih saya butuhkan dalam memenuhi dan mengembangkan kompetensi inti tersebut
              </td>
              <td className="border border-black p-1.5 text-[9.5px] leading-snug align-top">
                {record.core_competency_development?.future_needs}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* BAGIAN III: PUBLIKASI ILMIAH */}
      <div className="mb-4">
        <h3 className="font-bold text-xs mb-2 border-b border-black pb-1 uppercase tracking-wide">
          III. KOMPETENSI MENGHASILKAN PUBLIKASI ILMIAH
        </h3>
        <table className="w-full border-collapse border border-black text-[10px] leading-tight">
          <tbody>
            <tr>
              <td className="border border-black p-1.5 w-8 text-center font-bold align-top">1</td>
              <td className="border border-black p-1.5 w-72 font-medium align-top">
                Usaha–usaha yang telah saya lakukan untuk memenuhi dan mengembangkan kompetensi untuk menghasilkan publikasi ilmiah
              </td>
              <td className="border border-black p-1.5 text-[9.5px] leading-snug align-top">
                {record.scientific_publication?.efforts}
              </td>
            </tr>
            <tr>
              <td className="border border-black p-1.5 text-center font-bold align-top">2</td>
              <td className="border border-black p-1.5 font-medium align-top">
                Kendala yang saya hadapi dalam memenuhi dan mengembangkan kompetensi untuk menghasilkan publikasi ilmiah
              </td>
              <td className="border border-black p-1.5 text-[9.5px] leading-snug align-top">
                {record.scientific_publication?.challenges}
              </td>
            </tr>
            <tr>
              <td className="border border-black p-1.5 text-center font-bold align-top">3</td>
              <td className="border border-black p-1.5 font-medium align-top">
                Keberhasilan yang saya capai setelah mengikuti pengembangan keprofesian berkelanjutan untuk memenuhi dan mengembangkan kompetensi untuk menghasilkan publikasi ilmiah
              </td>
              <td className="border border-black p-1.5 text-[9.5px] leading-snug align-top">
                {record.scientific_publication?.achievements}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* BAGIAN IV: KARYA INOVATIF */}
      <div className="mb-4">
        <h3 className="font-bold text-xs mb-2 border-b border-black pb-1 uppercase tracking-wide">
          IV. KOMPETENSI MENGHASILKAN KARYA INOVATIF
        </h3>
        <table className="w-full border-collapse border border-black text-[10px] leading-tight">
          <tbody>
            <tr>
              <td className="border border-black p-1.5 w-8 text-center font-bold align-top">1</td>
              <td className="border border-black p-1.5 w-72 font-medium align-top">
                Usaha–usaha yang telah saya lakukan untuk memenuhi dan mengembangkan kompetensi untuk menghasilkan karya inovatif
              </td>
              <td className="border border-black p-1.5 text-[9.5px] leading-snug align-top">
                {record.innovative_work?.efforts}
              </td>
            </tr>
            <tr>
              <td className="border border-black p-1.5 text-center font-bold align-top">2</td>
              <td className="border border-black p-1.5 font-medium align-top">
                Kendala yang saya hadapi dalam memenuhi dan mengembangkan kompetensi untuk menghasilkan karya inovatif
              </td>
              <td className="border border-black p-1.5 text-[9.5px] leading-snug align-top">
                {record.innovative_work?.challenges}
              </td>
            </tr>
            <tr>
              <td className="border border-black p-1.5 text-center font-bold align-top">3</td>
              <td className="border border-black p-1.5 font-medium align-top">
                Keberhasilan yang saya capai setelah mengikuti pengembangan keprofesian berkelanjutan untuk memenuhi dan mengembangkan kompetensi untuk menghasilkan karya inovatif
              </td>
              <td className="border border-black p-1.5 text-[9.5px] leading-snug align-top">
                {record.innovative_work?.achievements}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* BAGIAN V: PENUNJANG PEMBELAJARAN BERKUALITAS */}
      <div className="mb-5">
        <h3 className="font-bold text-xs mb-2 border-b border-black pb-1 uppercase tracking-wide">
          V. KOMPETENSI UNTUK MENUNJANG PELAKSANAAN PEMBELAJARAN BERKUALITAS (TIK, BAHASA ASING, DSB)
        </h3>
        <table className="w-full border-collapse border border-black text-[10px] leading-tight">
          <tbody>
            <tr>
              <td className="border border-black p-1.5 w-8 text-center font-bold align-top">1</td>
              <td className="border border-black p-1.5 w-72 font-medium align-top">
                Usaha–usaha yang telah saya lakukan untuk memenuhi dan mengembangkan kompetensi penunjang pelaksanaan pembelajaran berkualitas
              </td>
              <td className="border border-black p-1.5 text-[9.5px] leading-snug align-top">
                {record.quality_learning_support?.efforts}
              </td>
            </tr>
            <tr>
              <td className="border border-black p-1.5 text-center font-bold align-top">2</td>
              <td className="border border-black p-1.5 font-medium align-top">
                Kendala yang saya hadapi dalam memenuhi dan mengembangkan kompetensi penunjang pelaksanaan pembelajaran berkualitas
              </td>
              <td className="border border-black p-1.5 text-[9.5px] leading-snug align-top">
                {record.quality_learning_support?.challenges}
              </td>
            </tr>
            <tr>
              <td className="border border-black p-1.5 text-center font-bold align-top">3</td>
              <td className="border border-black p-1.5 font-medium align-top">
                Keberhasilan yang saya capai setelah mengikuti pengembangan keprofesian berkelanjutan untuk memenuhi dan mengembangkan kompetensi penunjang pelaksanaan pembelajaran berkualitas
              </td>
              <td className="border border-black p-1.5 text-[9.5px] leading-snug align-top">
                {record.quality_learning_support?.achievements}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* CATATAN / FEEDBACK KEPALA SEKOLAH */}
      {record.headmaster_feedback && (
        <div className="mb-5 p-2.5 border border-black rounded-sm bg-slate-50/50">
          <p className="font-bold text-[10.5px] mb-1">Catatan &amp; Umpan Balik Kepala Sekolah :</p>
          <p className="text-[10px] leading-relaxed italic text-gray-900">
            {record.headmaster_feedback}
          </p>
        </div>
      )}

      {/* LEMBAR PENGESAHAN DUA PIHAK */}
      <div className="avoid-break-inside text-[10.5px] mt-6">
        <div className="text-right mb-2">
          <p>Sumberasih, {record.execution_date_formatted || record.execution_date || "28 Juli 2026"}</p>
        </div>

        <div className="grid grid-cols-2 gap-8 text-center pt-1">
          {/* Guru Mata Pelajaran */}
          <div>
            <p className="font-medium mb-1">Guru Mata Pelajaran,</p>
            <div className="h-20 flex items-center justify-center my-1">
              {computedTeacherSignature ? (
                <img
                  src={computedTeacherSignature}
                  alt="Tanda Tangan Barcode Guru Mata Pelajaran"
                  className="max-h-20 max-w-full object-contain mx-auto"
                />
              ) : (
                <div className="h-20"></div>
              )}
            </div>
            <p className="font-bold underline uppercase text-[10.5px]">{record.teacher_name}</p>
            <p className="text-[9.5px]">NIP. {record.teacher_nip || "-"}</p>
          </div>

          {/* Mengetahui Kepala Sekolah */}
          <div>
            <p className="font-medium mb-1">Mengetahui,</p>
            <p className="font-bold text-[10.5px]">Kepala SMA Negeri 1 Sumberasih</p>
            <div className="h-20 flex items-center justify-center my-1">
              {computedHeadmasterSignature ? (
                <img
                  src={computedHeadmasterSignature}
                  alt="Tanda Tangan Digital Kepala Sekolah"
                  className="max-h-20 max-w-full object-contain mx-auto"
                />
              ) : (
                <div className="h-20"></div>
              )}
            </div>
            <p className="font-bold underline uppercase text-[10.5px]">{headmasterName}</p>
            <p className="text-[9.5px]">NIP. {headmasterNip}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
