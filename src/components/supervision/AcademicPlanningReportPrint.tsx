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
            margin: 12mm 12mm 15mm 12mm;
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
            font-family: 'Times New Roman', Times, serif !important;
          }
          table {
            width: 100% !important;
            border-collapse: collapse !important;
            page-break-inside: auto !important;
            break-inside: auto !important;
          }
          thead {
            display: table-header-group !important;
          }
          tr {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          th, td {
            word-wrap: break-word !important;
            overflow-wrap: break-word !important;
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

      {/* KOP SURAT FORMAL RESMI */}
      <div className="flex items-center gap-4 pb-3 border-b-2 border-black mb-1">
        {schoolLogo ? (
          <img
            src={schoolLogo}
            alt="Logo Sekolah"
            className="w-20 h-20 object-contain flex-shrink-0"
          />
        ) : (
          <div className="w-16 h-16 border border-gray-400 flex items-center justify-center text-[10px] text-gray-500 flex-shrink-0">
            LOGO
          </div>
        )}
        <div className="flex-1 text-center">
          <p className="text-xs uppercase tracking-wider font-semibold">Pemerintah Provinsi Jawa Timur</p>
          <p className="text-xs uppercase tracking-wider font-semibold">Dinas Pendidikan</p>
          <h1 className="text-base font-extrabold uppercase tracking-wide my-0.5">
            {schoolName}
          </h1>
          <p className="text-[10px] text-gray-700 italic">
            Jl. Raya Muneng Kidul, Kec. Sumberasih, Kab. Probolinggo, Jawa Timur 67251 | Surel: sman1sumberasih@gmail.com
          </p>
        </div>
      </div>
      <div className="border-b border-black mb-5" />

      {/* JUDUL DOKUMEN */}
      <div className="text-center mb-6">
        <h2 className="text-sm font-extrabold uppercase tracking-wider underline">
          LAPORAN PERENCANAAN SUPERVISI AKADEMIK
        </h2>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-1 text-xs mt-2 font-medium">
          <span><strong>Sekolah:</strong> {schoolName}</span>
          <span>&bull;</span>
          <span><strong>Tahun Pelajaran:</strong> {academicYear}</span>
          <span>&bull;</span>
          <span><strong>Semester:</strong> {semester}</span>
          <span>&bull;</span>
          <span><strong>Kepala Sekolah:</strong> {headmasterName}</span>
        </div>
      </div>

      {/* A. LATAR BELAKANG */}
      <div className="mb-4 text-justify">
        <h3 className="font-bold text-xs uppercase mb-1">A. Latar Belakang</h3>
        <p className="text-[11px] leading-relaxed indent-6">
          Peningkatan kualitas pembelajaran di sekolah menengah atas merupakan upaya strategis dalam menciptakan pengalaman belajar yang berkesadaran, bermakna, dan menggembirakan. Berdasarkan hasil telaah dokumen Rencana Pelaksanaan Pembelajaran (RPP/Modul Ajar) dan hasil supervisi akademik semester sebelumnya di {schoolName}, masih ditemukan beberapa kesenjangan dalam praktik pembelajaran, antara lain keterlibatan siswa yang belum optimal, pembelajaran yang belum kontekstual, serta asesmen yang belum mengarah pada kemampuan berpikir tingkat tinggi (HOTS).
        </p>
        <p className="text-[11px] leading-relaxed indent-6 mt-1">
          Selain itu, integrasi Koding dan Kecerdasan Artifisial (KKA) sebagai bagian dari penguatan literasi digital dan berpikir komputasional juga perlu diperkuat dalam perencanaan pembelajaran guru. Oleh karena itu, diperlukan perencanaan supervisi akademik yang sistematis, berbasis data, dan berorientasi pada peningkatan kualitas pembelajaran melalui implementasi Pembelajaran Mendalam (PM) dan integrasi Pola Pikir Bertumbuh (Growth Mindset/PPB).
        </p>
      </div>

      {/* B. TUJUAN SUPERVISI AKADEMIK */}
      <div className="mb-4">
        <h3 className="font-bold text-xs uppercase mb-1">B. Tujuan Supervisi Akademik</h3>
        <ol className="list-decimal pl-5 space-y-0.5 text-[11px]">
          <li>Mengidentifikasi kesenjangan pembelajaran berdasarkan data RPP dan hasil supervisi sebelumnya secara objektif.</li>
          <li>Menentukan rencana pembinaan guru secara sistematis dan terukur sesuai kebutuhan lapangan.</li>
          <li>Meningkatkan kualitas perencanaan pembelajaran berbasis Pembelajaran Mendalam (PM) terintegrasi 8 Dimensi Profil Lulusan.</li>
          <li>Mendorong pemanfaatan teknologi digital dan integrasi KKA dalam pembelajaran yang bermakna.</li>
          <li>Menyiapkan pelaksanaan supervisi yang terarah, kolaboratif, dan berkelanjutan.</li>
        </ol>
      </div>

      {/* C. SASARAN */}
      <div className="mb-4">
        <h3 className="font-bold text-xs uppercase mb-1">C. Sasaran</h3>
        <p className="text-[11px]">
          Seluruh pendidik (guru mata pelajaran) di lingkungan {schoolName} sejumlah {items.length} guru, baik secara individu maupun kelompok berdasarkan kebutuhan pembinaan pedagogis.
        </p>
      </div>

      {/* D. RUANG LINGKUP */}
      <div className="mb-4">
        <h3 className="font-bold text-xs uppercase mb-1">D. Ruang Lingkup</h3>
        <div className={`grid gap-x-6 gap-y-0.5 text-[11px] pl-2 ${isPortrait ? "grid-cols-1" : "grid-cols-2"}`}>
          <div>1. Telaah dokumen RPP/Modul Ajar (tujuan, aktivitas, asesmen)</div>
          <div>5. Penyusunan instrumen supervisi telaah & observasi</div>
          <div>2. Analisis kesenjangan pembelajaran berbasis PM</div>
          <div>6. Penyusunan pedoman wawancara/refleksi klinis</div>
          <div>3. Integrasi KKA & literasi digital dalam pembelajaran</div>
          <div>7. Penyusunan jadwal supervisi akademik terbuka</div>
          <div>4. Perencanaan pembinaan (coaching, pelatihan, pendampingan)</div>
        </div>
      </div>

      {/* E. PERENCANAAN SUPERVISI AKADEMIK */}
      <div className="mb-4 text-justify">
        <h3 className="font-bold text-xs uppercase mb-1">E. Perencanaan Supervisi Akademik</h3>
        <div className="space-y-1.5 text-[11px]">
          <p>
            <strong>1. Analisis Akar Masalah Pembelajaran:</strong> Perencanaan diawali dengan analisis data hasil telaah RPP dan supervisi sebelumnya guna mengidentifikasi kesenjangan, khususnya pada implementasi Pembelajaran Mendalam (PM) dan integrasi PPB.
          </p>
          <p>
            <strong>2. Menentukan Solusi Pembinaan:</strong> Berdasarkan analisis, Kepala Sekolah merencanakan solusi pembinaan berupa coaching individual, pendampingan kelompok, dan fasilitasi Komunitas Belajar (Kombel) sekolah.
          </p>
          <p>
            <strong>3. Menyusun Jadwal Supervisi:</strong> Jadwal disusun secara sistematis dan terbuka dengan prinsip kesepakatan bersama pada tahap pra-observasi.
          </p>
          <p>
            <strong>4. Menyusun Instrumen Supervisi:</strong> Menyiapkan instrumen telaah RPP (kesesuaian tujuan, aktivitas PM, asesmen HOTS, integrasi KKA) dan instrumen observasi kelas (keterlibatan murid, pembelajaran bermakna, interaksi pembelajaran, berpikir kritis/komputasional).
          </p>
        </div>
      </div>

      {/* F. PROGRAM PERENCANAAN (TABEL RESMI) */}
      <div className="mb-6">
        <h3 className="font-bold text-xs uppercase mb-1.5">F. Program Perencanaan Supervisi Akademik</h3>
        <div className="overflow-x-auto print:overflow-visible">
          <table className={`w-full border-collapse border border-black table-fixed ${isPortrait ? "text-[9px]" : "text-[10px]"}`}>
            <thead>
              <tr className="bg-gray-100 font-bold text-center">
                <th className="border border-black px-1 py-1.5 w-[5%]">No</th>
                <th className="border border-black px-1.5 py-1.5 w-[18%]">Nama Pendidik</th>
                <th className="border border-black px-1.5 py-1.5 w-[14%]">Kelas & Mapel</th>
                <th className="border border-black px-1.5 py-1.5 w-[25%]">Hasil Identifikasi (RPP & Supervisi Awal)</th>
                <th className="border border-black px-1.5 py-1.5 w-[16%]">Akar Masalah</th>
                <th className="border border-black px-1.5 py-1.5 w-[14%]">Rencana Solusi oleh KS</th>
                <th className="border border-black px-1 py-1.5 w-[8%]">Waktu</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.no} className="align-top hover:bg-gray-50/50">
                  <td className="border border-black px-1 py-1 text-center font-bold">{it.no}</td>
                  <td className="border border-black px-1.5 py-1 font-semibold">{it.teacher_name}</td>
                  <td className="border border-black px-1 py-1 text-center font-medium">
                    {it.class_name} <br /><span className="text-[8.5px] text-gray-700">({it.subject})</span>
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

      {/* G. PENUTUP */}
      <div className="mb-6 text-justify avoid-break-inside">
        <h3 className="font-bold text-xs uppercase mb-1">G. Penutup</h3>
        <p className="text-[11px] leading-relaxed indent-6">
          Program perencanaan supervisi akademik ini disusun sebagai dasar pelaksanaan supervisi yang sistematis dan berkelanjutan di {schoolName}. Melalui penguatan Pembelajaran Mendalam (PM) dan integrasi Koding serta Kecerdasan Artifisial (KKA), diharapkan kualitas pembelajaran meningkat dan memberikan dampak nyata terhadap pengalaman belajar peserta didik. Seluruh instrumen dan jadwal perencanaan terlampir sebagai bagian tak terpisahkan dari dokumen ini.
        </p>
      </div>

      {/* TANDA TANGAN FORMAL RESMI */}
      <div className="avoid-break-inside flex justify-end mt-8 mr-4">
        <div className="text-center w-72">
          <p className="text-xs mb-0.5">
            Probolinggo, {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
          </p>
          <p className="text-xs font-semibold mb-1">Kepala Sekolah,</p>
          <div className="h-20 flex items-center justify-center my-1">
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
          <p className="text-xs font-extrabold uppercase underline tracking-wide">
            {headmasterName}
          </p>
          <p className="text-[11px]">NIP. {headmasterNip}</p>
        </div>
      </div>
    </div>
  );
}
