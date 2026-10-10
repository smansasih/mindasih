"use client";

import React, { useEffect, useState } from "react";
import { formatPersonNameWithTitle, setDocumentPrintTitle } from "@/lib/print-helpers";
import { generateDocumentSignatureQr, getAdminHeadmasterSignature } from "@/lib/documentSignature";
import { SupervisionEvaluationItem } from "@/lib/supervisionReportData";

interface AcademicEvaluationReportPrintProps {
  items: SupervisionEvaluationItem[];
  academicYear?: string;
  semester?: string;
  appConfig?: any;
  paperOrientation?: "portrait" | "landscape";
}

export default function AcademicEvaluationReportPrint({
  items = [],
  academicYear = "2026/2027",
  semester = "Ganjil",
  appConfig,
  paperOrientation = "portrait",
}: AcademicEvaluationReportPrintProps) {
  const [computedHeadmasterSignature, setComputedHeadmasterSignature] = useState<string | null>(null);

  const schoolName = appConfig?.school_name || "SMA NEGERI 1 SUMBERASIH";
  const schoolLogo = appConfig?.school_logo_url || appConfig?.app_logo_url || null;
  const schoolAddress = appConfig?.school_address || "Jl. Raya Probolinggo - Surabaya KM. 08, Kec. Sumberasih, Kab. Probolinggo";
  const headmasterName = formatPersonNameWithTitle(
    (appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd").replace(/MUHLAS FAUZI/g, "Muhlas Fauzi")
  );
  const headmasterNip = appConfig?.headmaster_nip || "19770214 201001 1 013";

  useEffect(() => {
    if (typeof document !== "undefined") {
      setDocumentPrintTitle("laporan_evaluasi_supervisi_akademik", "SMA_Negeri_1_Sumberasih");
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const docId = `RPT-EVAL-${academicYear.replace(/[^a-zA-Z0-9]/g, "")}-${semester.toUpperCase()}`;
    const docTitle = `Laporan Evaluasi dan Tindak Lanjut Supervisi Akademik TA ${academicYear} (${semester})`;

    async function loadSignatures() {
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
  }, [academicYear, semester, headmasterName, headmasterNip, schoolName, appConfig?.school_id]);

  const isPortrait = paperOrientation === "portrait";

  return (
    <div
      className={`w-full mx-auto bg-white text-black p-6 sm:p-10 leading-normal text-[11px] print:p-0 print:m-0 print:max-w-none print:shadow-none print:w-full font-serif ${
        isPortrait ? "max-w-[210mm]" : "max-w-[297mm]"
      }`}
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      {/* Global Print Isolation Styles for A4 Paper */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          @page {
            size: A4 ${paperOrientation};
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
            overflow: visible !important;
            position: static !important;
            font-family: 'Times New Roman', Times, serif !important;
          }
          div, main, section, article {
            overflow: visible !important;
            max-height: none !important;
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
            word-break: break-word !important;
          }
          .avoid-break-inside {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          .page-break-before {
            page-break-before: always !important;
            break-before: page !important;
          }
        }
      `}} />

      {/* KOP SURAT FORMAL RESMI SEKOLAH */}
      <div className="relative flex items-center justify-between pb-2 avoid-break-inside">
        {schoolLogo ? (
          <img
            src={schoolLogo}
            alt="Logo Sekolah"
            className="w-16 h-16 sm:w-20 sm:h-20 object-contain flex-shrink-0 absolute left-0 top-1/2 -translate-y-1/2"
          />
        ) : (
          <div className="w-16 h-16 border border-gray-400 flex items-center justify-center text-[10px] text-gray-500 flex-shrink-0 absolute left-0 top-1/2 -translate-y-1/2">
            LOGO
          </div>
        )}
        <div className="w-full text-center px-16 sm:px-20">
          <p className="text-xs sm:text-sm uppercase tracking-wider font-semibold text-black leading-tight">
            Pemerintah Provinsi Jawa Timur
          </p>
          <p className="text-xs sm:text-sm uppercase tracking-wider font-semibold text-black leading-tight">
            Dinas Pendidikan
          </p>
          <h2 className="text-base sm:text-xl font-extrabold uppercase tracking-wide my-0.5 text-black leading-tight">
            {schoolName}
          </h2>
          <p className="text-[10px] sm:text-[11px] text-gray-800 leading-snug">
            {schoolAddress}
          </p>
        </div>
      </div>

      {/* GARIS GANDA KOP KEDINASAN RESMI */}
      <div className="border-b-[3px] border-black mt-1 avoid-break-inside"></div>
      <div className="border-b border-black mt-[2px] mb-5 avoid-break-inside"></div>

      {/* JUDUL DOKUMEN */}
      <div className="text-center mb-5 avoid-break-inside">
        <h1 className="text-sm sm:text-base font-bold uppercase tracking-wider text-black">
          LAPORAN EVALUASI, REFLEKSI<br />
          DAN TINDAK LANJUT HASIL SUPERVISI AKADEMIK
        </h1>
      </div>

      {/* METADATA SEKOLAH (PERSIS SESUAI TEMPLATE PDF: RATA KIRI DENGAN TITIK DUA RAPI) */}
      <div className="mb-5 text-[11px] leading-relaxed">
        <table className="text-[11px] leading-relaxed border-none">
          <tbody>
            <tr>
              <td className="w-32 py-0.5 font-normal">Sekolah</td>
              <td className="w-4 py-0.5">:</td>
              <td className="py-0.5 font-normal">{schoolName}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-normal">Tahun Pelajaran</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5 font-normal">{academicYear}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-normal">Semester</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5 font-normal">{semester}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-normal">Kepala Sekolah</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5 font-normal">{headmasterName}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* A. LATAR BELAKANG */}
      <div className="mb-4 text-justify">
        <h3 className="font-bold text-[11px] uppercase mb-1">A. Latar Belakang</h3>
        <p className="text-[11px] leading-relaxed indent-6">
          Supervisi akademik yang telah dilaksanakan tidak berhenti pada observasi dan pemberian umpan balik, tetapi perlu ditindaklanjuti melalui evaluasi, refleksi, dan tindak lanjut agar memberikan dampak nyata terhadap peningkatan kualitas pembelajaran.
        </p>
        <p className="text-[11px] leading-relaxed indent-6 mt-1">
          Berdasarkan laporan pelaksanaan supervisi akademik, masih ditemukan kesenjangan dalam praktik pembelajaran, khususnya pada keterlibatan murid, pembelajaran kontekstual, asesmen berbasis HOTS, serta integrasi Koding dan Kecerdasan Artifisial (KKA). Oleh karena itu, diperlukan program evaluasi, refleksi, dan tindak lanjut yang berbasis data, reflektif, dan berkelanjutan.
        </p>
      </div>

      {/* B. TUJUAN SUPERVISI AKADEMIK */}
      <div className="mb-4">
        <h3 className="font-bold text-[11px] uppercase mb-1">B. Tujuan Supervisi Akademik</h3>
        <ol className="list-decimal pl-6 space-y-0.5 text-[11px] leading-relaxed">
          <li>Mengidentifikasi hasil supervisi akademik secara objektif berbasis data</li>
          <li>Menganalisis penyebab kesenjangan pembelajaran</li>
          <li>Menetapkan prioritas perbaikan pembelajaran</li>
          <li>Menyusun tindak lanjut yang spesifik dan terukur</li>
          <li>Memastikan keberlanjutan perbaikan melalui monitoring</li>
        </ol>
      </div>

      {/* C. SASARAN */}
      <div className="mb-4 text-justify">
        <h3 className="font-bold text-[11px] uppercase mb-1">C. Sasaran</h3>
        <p className="text-[11px] leading-relaxed">
          Seluruh guru {schoolName} berdasarkan hasil supervisi akademik.
        </p>
      </div>

      {/* D. RUANG LINGKUP */}
      <div className="mb-4">
        <h3 className="font-bold text-[11px] uppercase mb-1">D. Ruang Lingkup</h3>
        <ol className="list-decimal pl-6 space-y-0.5 text-[11px] leading-relaxed">
          <li>Evaluasi hasil supervisi (data &amp; skor)</li>
          <li>Refleksi berbasis analisis penyebab</li>
          <li>Penyusunan tindak lanjut (RTL)</li>
          <li>Pendampingan guru (coaching, mentoring, pelatihan)</li>
          <li>Monitoring dan supervisi ulang</li>
        </ol>
      </div>

      {/* E. PROGRAM KEGIATAN */}
      <div className="mb-4 text-justify">
        <h3 className="font-bold text-[11px] uppercase mb-1">E. Program Kegiatan :</h3>
        <div className="space-y-1 text-[11px] leading-relaxed">
          <p><strong>1. Evaluasi</strong></p>
          <ul className="list-disc pl-6 space-y-0.5 mb-1.5">
            <li>Mengumpulkan data pra-observasi, observasi, dan pasca-observasi</li>
            <li>Menganalisis data secara kuantitatif dan kualitatif</li>
            <li>Mengidentifikasi capaian dan kesenjangan pembelajaran</li>
          </ul>

          <p><strong>2. Refleksi</strong></p>
          <ul className="list-disc pl-6 space-y-0.5 mb-1.5">
            <li>Mengkaji penyebab masalah pembelajaran</li>
            <li>Mengidentifikasi faktor pendukung dan penghambat</li>
            <li>Menentukan prioritas perbaikan</li>
          </ul>

          <p><strong>3. Tindak Lanjut</strong></p>
          <ul className="list-disc pl-6 space-y-0.5">
            <li>Menyusun perbaikan yang spesifik dan terukur</li>
            <li>Melaksanakan coaching, mentoring, atau pelatihan</li>
            <li>Menetapkan jadwal monitoring dan supervisi ulang</li>
          </ul>
        </div>
      </div>

      {/* F. HASIL EVALUASI, REFLEKSI, DAN TINDAK LANJUT */}
      <div className="mb-6">
        <h3 className="font-bold text-[11px] uppercase mb-1.5">F. Hasil Evaluasi, Refleksi, dan Tindak Lanjut</h3>
        <div className="overflow-x-auto print:overflow-visible">
          <table className={`w-full border-collapse border border-black table-fixed ${isPortrait ? "text-[8.5px]" : "text-[9.5px]"}`}>
            <thead>
              <tr className="bg-gray-100 font-bold text-center">
                <th className="border border-black px-1 py-1.5 w-[4%]">No</th>
                <th className="border border-black px-1.5 py-1.5 w-[18%]">Nama Pendidik</th>
                <th className="border border-black px-1.5 py-1.5 w-[18%]">Hasil Evaluasi (Data &amp; Skor)</th>
                <th className="border border-black px-1.5 py-1.5 w-[20%]">Refleksi (Analisis Penyebab)</th>
                <th className="border border-black px-1.5 py-1.5 w-[22%]">Tindak Lanjut (Perbaikan Spesifik)</th>
                <th className="border border-black px-1.5 py-1.5 w-[12%]">Peran Kepala Sekolah</th>
                <th className="border border-black px-1.5 py-1.5 w-[6%]">Waktu</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.no} className="align-top hover:bg-gray-50/50">
                  <td className="border border-black px-1 py-1 text-center font-bold">{it.no}</td>
                  <td className="border border-black px-1.5 py-1 font-semibold">
                    {it.teacher_name}
                    <div className="text-[8px] font-normal text-gray-700 mt-0.5">
                      {it.class_name} ({it.subject})
                    </div>
                  </td>
                  <td className="border border-black px-1.5 py-1 text-justify">{it.hasil_evaluasi}</td>
                  <td className="border border-black px-1.5 py-1 text-justify">{it.refleksi}</td>
                  <td className="border border-black px-1.5 py-1 text-justify font-medium">{it.tindak_lanjut}</td>
                  <td className="border border-black px-1.5 py-1 text-justify">{it.peran_ks}</td>
                  <td className="border border-black px-1 py-1 text-center whitespace-normal">{it.waktu}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* G. SIMPULAN */}
      <div className="mb-4 text-justify avoid-break-inside">
        <h3 className="font-bold text-[11px] uppercase mb-1">G. Simpulan</h3>
        <p className="text-[11px] leading-relaxed indent-6">
          Hasil evaluasi menunjukkan bahwa pembelajaran sudah berjalan dengan baik, namun masih perlu penguatan pada keterlibatan murid, pembelajaran kontekstual, asesmen HOTS, dan integrasi KKA. Melalui refleksi berbasis data, diperoleh pemahaman bahwa permasalahan utama terletak pada strategi pembelajaran dan pemahaman guru terhadap Pembelajaran Mendalam. Tindak lanjut difokuskan pada perbaikan spesifik melalui coaching, pendampingan, dan pelatihan yang berkelanjutan.
        </p>
      </div>

      {/* H. PENUTUP */}
      <div className="mb-6 text-justify avoid-break-inside">
        <h3 className="font-bold text-[11px] uppercase mb-1">H. Penutup</h3>
        <p className="text-[11px] leading-relaxed indent-6">
          Program evaluasi, refleksi, dan tindak lanjut ini disusun untuk memastikan bahwa supervisi akademik tidak berhenti pada kegiatan observasi, tetapi berlanjut pada perbaikan nyata dalam pembelajaran. Melalui pendekatan berbasis data, reflektif, dan berkelanjutan, diharapkan kualitas pembelajaran meningkat dan berdampak pada pengalaman belajar murid yang lebih bermakna, berkesadaran, dan menggembirakan.
        </p>
      </div>

      {/* TANDA TANGAN (PERSIS FORMAT TEMPLATE D:\PROJECT\MINDASIH\LAPORAN EVALUASI SUPERVISI AKADEMIK.pdf) */}
      <div className="avoid-break-inside mt-6 mb-4">
        <div className="text-left w-72">
          <p className="text-[11px] mb-0.5">
            Probolinggo, {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
          </p>
          <p className="text-[11px] font-semibold mb-1">Kepala Sekolah</p>
          <div className="h-20 flex items-center justify-start my-1">
            {computedHeadmasterSignature ? (
              <img
                src={computedHeadmasterSignature}
                alt="Tanda Tangan Kepala Sekolah"
                className="max-h-20 max-w-[170px] object-contain"
              />
            ) : (
              <div className="h-16 w-32 border border-dashed border-gray-300 flex items-center justify-center text-[10px] text-gray-400">
                (Tanda Tangan Digital)
              </div>
            )}
          </div>
          <p className="text-[11px] font-extrabold uppercase underline tracking-wide">
            {headmasterName}
          </p>
          <p className="text-[10px]">NIP. {headmasterNip}</p>
        </div>
      </div>
    </div>
  );
}
