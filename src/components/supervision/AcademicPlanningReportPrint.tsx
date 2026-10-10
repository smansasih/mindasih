"use client";

import React, { useEffect, useState } from "react";
import { formatPersonNameWithTitle, setDocumentPrintTitle } from "@/lib/print-helpers";
import { generateDocumentSignatureQr, getAdminHeadmasterSignature } from "@/lib/documentSignature";
import { SupervisionPlanningItem } from "@/lib/supervisionReportData";

interface AcademicPlanningReportPrintProps {
  items: SupervisionPlanningItem[];
  academicYear?: string;
  semester?: string;
  appConfig?: any;
  paperOrientation?: "portrait" | "landscape";
}

export default function AcademicPlanningReportPrint({
  items = [],
  academicYear = "2026/2027",
  semester = "Ganjil",
  appConfig,
  paperOrientation = "portrait",
}: AcademicPlanningReportPrintProps) {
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
      setDocumentPrintTitle("laporan_perencanaan_supervisi_akademik", "SMA_Negeri_1_Sumberasih");
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const docId = `RPT-PLAN-${academicYear.replace(/[^a-zA-Z0-9]/g, "")}-${semester.toUpperCase()}`;
    const docTitle = `Laporan Perencanaan Supervisi Akademik TA ${academicYear} (${semester})`;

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
          LAPORAN PERENCANAAN SUPERVISI AKADEMIK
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
          Peningkatan kualitas pembelajaran di sekolah merupakan upaya strategis dalam menciptakan pengalaman belajar yang berkesadaran, bermakna, dan menggembirakan. Berdasarkan hasil telaah RPP dan hasil supervisi akademik semester sebelumnya di {schoolName}, masih ditemukan beberapa kesenjangan dalam praktik pembelajaran, antara lain keterlibatan siswa yang belum optimal, pembelajaran yang belum kontekstual, serta asesmen yang belum mengarah pada kemampuan berpikir tingkat tinggi (HOTS).
        </p>
        <p className="text-[11px] leading-relaxed indent-6 mt-1">
          Selain itu, integrasi Koding dan Kecerdasan Artifisial (KKA) sebagai bagian dari penguatan literasi digital dan berpikir komputasional juga belum tampak dalam perencanaan pembelajaran guru. Oleh karena itu, diperlukan perencanaan supervisi akademik yang sistematis, berbasis data, dan berorientasi pada peningkatan kualitas pembelajaran melalui implementasi Pembelajaran Mendalam (PM) dan integrasi KKA.
        </p>
      </div>

      {/* B. TUJUAN SUPERVISI AKADEMIK */}
      <div className="mb-4">
        <h3 className="font-bold text-[11px] uppercase mb-1">B. Tujuan Supervisi Akademik</h3>
        <ol className="list-decimal pl-6 space-y-0.5 text-[11px] leading-relaxed">
          <li>Mengidentifikasi kesenjangan pembelajaran berdasarkan data RPP dan hasil supervisi sebelumnya</li>
          <li>Menentukan rencana pembinaan guru secara sistematis</li>
          <li>Meningkatkan kualitas perencanaan pembelajaran berbasis PM</li>
          <li>Mendorong integrasi KKA dalam pembelajaran</li>
          <li>Menyiapkan pelaksanaan supervisi yang terarah dan berkelanjutan</li>
        </ol>
      </div>

      {/* C. SASARAN */}
      <div className="mb-4 text-justify">
        <h3 className="font-bold text-[11px] uppercase mb-1">C. Sasaran</h3>
        <p className="text-[11px] leading-relaxed">
          Seluruh guru {schoolName}, baik secara individu maupun kelompok berdasarkan kebutuhan pembinaan.
        </p>
      </div>

      {/* D. RUANG LINGKUP */}
      <div className="mb-4">
        <h3 className="font-bold text-[11px] uppercase mb-1">D. Ruang Lingkup</h3>
        <ol className="list-decimal pl-6 space-y-0.5 text-[11px] leading-relaxed">
          <li>Telaah RPP (tujuan, aktivitas, asesmen)</li>
          <li>Analisis kesenjangan pembelajaran berbasis PM</li>
          <li>Integrasi KKA dalam pembelajaran</li>
          <li>Perencanaan pembinaan (coaching, pelatihan, pendampingan)</li>
          <li>Penyusunan instrumen supervisi</li>
          <li>Penyusunan pedoman wawancara/refleksi</li>
          <li>Penyusunan jadwal supervisi</li>
        </ol>
      </div>

      {/* E. PERENCANAAN SUPERVISI AKADEMIK */}
      <div className="mb-4 text-justify">
        <h3 className="font-bold text-[11px] uppercase mb-1">E. Perencanaan Supervisi Akademik</h3>
        <div className="space-y-1.5 text-[11px] leading-relaxed">
          <p>
            <strong>1. Analisis Akar Masalah Pembelajaran</strong><br />
            Perencanaan diawali dengan analisis data hasil telaah RPP dan hasil supervisi sebelumnya untuk mengidentifikasi kesenjangan pembelajaran, khususnya pada implementasi Pembelajaran Mendalam (PM) dan integrasi KKA.
          </p>
          <p>
            <strong>2. Menentukan Solusi Pembinaan</strong><br />
            Berdasarkan hasil analisis, kepala sekolah merencanakan solusi pembinaan berupa coaching, pendampingan, dan pelatihan yang sesuai dengan kebutuhan guru.
          </p>
          <p>
            <strong>3. Menyusun Jadwal Supervisi</strong><br />
            Jadwal disusun secara sistematis dan terbuka untuk memastikan supervisi berjalan terencana dan berkelanjutan.
          </p>
          <p>
            <strong>4. Menyusun Instrumen Supervisi</strong><br />
            Pada tahap ini kepala sekolah merencanakan penyusunan: instrumen telaah perencanaan pembelajaran, instrumen observasi pelaksanaan pembelajaran, pedoman/rambu-rambu wawancara/reflektif yang semuanya diselaraskan dengan indikator PM dan KKA.
          </p>
          <div className="pl-4 space-y-1">
            <div>
              <span className="font-semibold underline">Instrumen Telaah RPP:</span>
              <ul className="list-disc pl-5 mt-0.5 space-y-0.5">
                <li>Kesesuaian tujuan</li>
                <li>Aktivitas pembelajaran (PM)</li>
                <li>Asesmen (HOTS)</li>
                <li>Integrasi KKA</li>
              </ul>
            </div>
            <div>
              <span className="font-semibold underline">Instrumen Observasi Pelaksanaan Pembelajaran:</span>
              <ul className="list-disc pl-5 mt-0.5 space-y-0.5">
                <li>Keterlibatan siswa</li>
                <li>Pembelajaran bermakna</li>
                <li>Interaksi pembelajaran</li>
                <li>Aktivitas berpikir komputasional</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* F. PROGRAM PERENCANAAN (TABEL RESMI PERSIS FORMAT TEMPLATE) */}
      <div className="mb-6">
        <h3 className="font-bold text-[11px] uppercase mb-1.5">F. Program Perencanaan</h3>
        <div className="overflow-x-auto print:overflow-visible">
          <table className={`w-full border-collapse border border-black table-fixed ${isPortrait ? "text-[9px]" : "text-[10px]"}`}>
            <thead>
              <tr className="bg-gray-100 font-bold text-center">
                <th className="border border-black px-1 py-1.5 w-[5%]">No</th>
                <th className="border border-black px-1.5 py-1.5 w-[18%]">Nama Pendidik</th>
                <th className="border border-black px-1.5 py-1.5 w-[10%]">Kelas</th>
                <th className="border border-black px-1.5 py-1.5 w-[28%]">
                  Hasil Identifikasi (Data Perencanaan Pembelajaran &amp; Hasil Supervisi Sebelumnya)
                </th>
                <th className="border border-black px-1.5 py-1.5 w-[17%]">Akar Masalah</th>
                <th className="border border-black px-1.5 py-1.5 w-[15%]">Rencana Solusi oleh Kepala Sekolah</th>
                <th className="border border-black px-1.5 py-1.5 w-[7%]">Waktu</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.no} className="align-top hover:bg-gray-50/50">
                  <td className="border border-black px-1 py-1 text-center font-bold">{it.no}</td>
                  <td className="border border-black px-1.5 py-1 font-semibold">{it.teacher_name}</td>
                  <td className="border border-black px-1 py-1 text-center font-medium">
                    {it.class_name} <br /><span className="text-[8px] text-gray-700">({it.subject})</span>
                  </td>
                  <td className="border border-black px-1.5 py-1 text-justify">{it.identifikasi}</td>
                  <td className="border border-black px-1.5 py-1 text-justify">{it.akar_masalah}</td>
                  <td className="border border-black px-1.5 py-1 text-justify">{it.rencana_solusi}</td>
                  <td className="border border-black px-1 py-1 text-center whitespace-normal">{it.waktu}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* G. PENUTUP (PERSIS SESUAI TEMPLATE DAN CONTOH) */}
      <div className="mb-6 text-justify avoid-break-inside">
        <h3 className="font-bold text-[11px] uppercase mb-1">G. Penutup</h3>
        <p className="text-[11px] leading-relaxed indent-6">
          Program perencanaan supervisi akademik ini disusun sebagai dasar pelaksanaan supervisi yang sistematis dan berkelanjutan. Melalui penguatan Pembelajaran Mendalam (PM) dan integrasi Koding serta Kecerdasan Artifisial (KKA), diharapkan kualitas pembelajaran meningkat dan memberikan dampak nyata terhadap pengalaman belajar. Semua dokumen perencanaan supervisi akademik ada pada lampiran di laporan ini.
        </p>
      </div>

      {/* TANDA TANGAN (PERSIS FORMAT TEMPLATE D:\PROJECT\MINDASIH\LAPORAN PERENCANAAN SUPERVISI AKADEMIK.pdf) */}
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
