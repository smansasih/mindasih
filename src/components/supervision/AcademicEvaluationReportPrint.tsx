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

      {/* KOP SURAT FORMAL */}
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
          LAPORAN EVALUASI, REFLEKSI DAN TINDAK LANJUT HASIL SUPERVISI AKADEMIK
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
          Supervisi akademik yang telah dilaksanakan di {schoolName} tidak berhenti pada kegiatan observasi kelas dan pemberian umpan balik lisan, melainkan harus ditindaklanjuti secara berkesinambungan melalui evaluasi, refleksi kritis, dan rencana tindak lanjut (RTL) yang nyata agar memberikan dampak terukur terhadap peningkatan mutu proses belajar mengajar.
        </p>
        <p className="text-[11px] leading-relaxed indent-6 mt-1">
          Berdasarkan hasil laporan pelaksanaan supervisi akademik, masih ditemukan kesenjangan pedagogis yang perlu pembinaan intensif, khususnya pada aspek diferensiasi proses, penguatan asesmen berbasis nalar kritis tingkat tinggi (HOTS), serta integrasi literasi digital dan berpikir komputasional. Oleh karena itu, diperlukan program evaluasi, refleksi, dan tindak lanjut yang berbasis data, reflektif, kolaboratif, dan terukur.
        </p>
      </div>

      {/* B. TUJUAN */}
      <div className="mb-4">
        <h3 className="font-bold text-xs uppercase mb-1">B. Tujuan Supervisi Akademik</h3>
        <ol className="list-decimal pl-5 space-y-0.5 text-[11px]">
          <li>Mengidentifikasi capaian hasil supervisi akademik secara objektif berbasis data kuantitatif dan kualitatif.</li>
          <li>Menganalisis akar penyebab kesenjangan dalam pelaksanaan praktik pembelajaran di kelas.</li>
          <li>Menetapkan prioritas perbaikan pembelajaran yang paling berdampak pada pengalaman murid.</li>
          <li>Menyusun rencana tindak lanjut (RTL) yang spesifik, relevan, dan terukur bagi setiap guru.</li>
          <li>Memastikan keberlanjutan perbaikan mutu pembelajaran melalui pendampingan dan monitoring berkala.</li>
        </ol>
      </div>

      {/* C. SASARAN */}
      <div className="mb-4">
        <h3 className="font-bold text-xs uppercase mb-1">C. Sasaran</h3>
        <p className="text-[11px]">
          Seluruh pendidik (guru mata pelajaran) {schoolName} sejumlah {items.length} guru berdasarkan capaian evaluasi dan refleksi supervisi akademik semester {semester}.
        </p>
      </div>

      {/* D. RUANG LINGKUP */}
      <div className="mb-4">
        <h3 className="font-bold text-xs uppercase mb-1">D. Ruang Lingkup</h3>
        <div className={`grid gap-x-6 gap-y-0.5 text-[11px] pl-2 ${isPortrait ? "grid-cols-1" : "grid-cols-2"}`}>
          <div>1. Evaluasi komprehensif hasil supervisi (data skor telaah & observasi)</div>
          <div>4. Pendampingan profesional (coaching, mentoring, workshop Kombel)</div>
          <div>2. Refleksi klinis berbasis analisis penyebab kendala belajar</div>
          <div>5. Monitoring implementasi RTL dan supervisi siklus lanjutan</div>
          <div>3. Penyusunan Rencana Tindak Lanjut (RTL) spesifik per guru</div>
        </div>
      </div>

      {/* E. PROGRAM KEGIATAN */}
      <div className="mb-4 text-justify">
        <h3 className="font-bold text-xs uppercase mb-1">E. Program Kegiatan</h3>
        <div className="space-y-1.5 text-[11px]">
          <p>
            <strong>1. Evaluasi:</strong> Mengumpulkan seluruh data instrumen pra-observasi, observasi pembelajaran, dan pasca-observasi; menganalisis data secara kuantitatif (skor ketercapaian) dan kualitatif; mengidentifikasi tren kekuatan serta kelemahan umum.
          </p>
          <p>
            <strong>2. Refleksi:</strong> Mengkaji faktor pendukung dan penghambat proses pembelajaran bersama pendidik; mendorong kesadaran diri (self-awareness) guru mengenai dampak pedagogis terhadap respon murid; menentukan fokus perbaikan utama.
          </p>
          <p>
            <strong>3. Tindak Lanjut:</strong> Menyusun intervensi pembinaan spesifik (coaching pedagogis satu-satu, pemodelan perangkat ajar diferensiasi, fasilitasi media); menetapkan target waktu penyelesaian dan jadwal monitoring.
          </p>
        </div>
      </div>

      {/* F. HASIL EVALUASI, REFLEKSI, DAN TINDAK LANJUT (TABEL) */}
      <div className="mb-6">
        <h3 className="font-bold text-xs uppercase mb-1.5">F. Hasil Evaluasi, Refleksi, dan Tindak Lanjut Supervisi Akademik</h3>
        <div className="overflow-x-auto print:overflow-visible">
          <table className={`w-full border-collapse border border-black table-fixed ${isPortrait ? "text-[8.5px]" : "text-[9.5px]"}`}>
            <thead>
              <tr className="bg-gray-100 font-bold text-center">
                <th className="border border-black px-1 py-1.5 w-[4%]">No</th>
                <th className="border border-black px-1.5 py-1.5 w-[18%]">Nama Pendidik</th>
                <th className="border border-black px-1.5 py-1.5 w-[20%]">Hasil Evaluasi (Data & Skor)</th>
                <th className="border border-black px-1.5 py-1.5 w-[20%]">Refleksi (Analisis Penyebab)</th>
                <th className="border border-black px-1.5 py-1.5 w-[22%]">Tindak Lanjut (Perbaikan Spesifik)</th>
                <th className="border border-black px-1.5 py-1.5 w-[10%]">Peran Kepala Sekolah</th>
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
                      {it.subject} - {it.class_name}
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
        <h3 className="font-bold text-xs uppercase mb-1">G. Simpulan</h3>
        <p className="text-[11px] leading-relaxed indent-6">
          Hasil evaluasi menyeluruh menunjukkan bahwa pembelajaran di {schoolName} telah berjalan dengan sangat baik dan memenuhi standar kompetensi yang ditetapkan. Namun demikian, guna menggapai keunggulan Pembelajaran Mendalam (Deep Learning), penguatan berkelanjutan tetap difokuskan pada:
        </p>
        <ol className="list-decimal pl-8 space-y-0.5 text-[11px] mt-1">
          <li>Peningkatan variasi scaffolding pembelajaran berdiferensiasi untuk menjangkau setiap profil murid.</li>
          <li>Perumusan instrumen asesmen refleksi diri murid yang lebih tajam dan berbasis nalar kritis (HOTS).</li>
          <li>Pemberdayaan kemitraan belajar di dalam kelas melalui diskusi kelompok terstruktur dan pembagian peran yang adil.</li>
          <li>Fasilitasi pendampingan berkelanjutan melalui Komunitas Belajar (Kombel) antarmapel.</li>
        </ol>
      </div>

      {/* H. PENUTUP */}
      <div className="mb-6 text-justify avoid-break-inside">
        <h3 className="font-bold text-xs uppercase mb-1">H. Penutup</h3>
        <p className="text-[11px] leading-relaxed indent-6">
          Program evaluasi, refleksi, dan tindak lanjut ini disusun untuk menjamin bahwa supervisi akademik menjadi wadah pertumbuhan profesional yang memberdayakan guru dan berdampak nyata bagi murid. Melalui pendekatan coaching berbasis data, diharapkan budaya mutu dan Pola Pikir Bertumbuh di {schoolName} semakin kokoh dan berkelanjutan.
        </p>
      </div>

      {/* TANDA TANGAN FORMAL */}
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
