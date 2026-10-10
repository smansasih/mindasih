"use client";

import React, { useEffect, useState } from "react";
import { formatPersonNameWithTitle, setDocumentPrintTitle } from "@/lib/print-helpers";
import { generateDocumentSignatureQr, getAdminHeadmasterSignature } from "@/lib/documentSignature";
import {
  SupervisionImplementationScheduleItem,
  SupervisionImplementationResultItem,
} from "@/lib/supervisionReportData";

interface AcademicImplementationReportPrintProps {
  scheduleItems: SupervisionImplementationScheduleItem[];
  resultItems: SupervisionImplementationResultItem[];
  academicYear?: string;
  semester?: string;
  appConfig?: any;
  paperOrientation?: "portrait" | "landscape";
}

export default function AcademicImplementationReportPrint({
  scheduleItems = [],
  resultItems = [],
  academicYear = "2026/2027",
  semester = "Ganjil",
  appConfig,
  paperOrientation = "portrait",
}: AcademicImplementationReportPrintProps) {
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
      setDocumentPrintTitle("laporan_pelaksanaan_supervisi_akademik", "SMA_Negeri_1_Sumberasih");
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    const docId = `RPT-ACT-${academicYear.replace(/[^a-zA-Z0-9]/g, "")}-${semester.toUpperCase()}`;
    const docTitle = `Laporan Pelaksanaan Supervisi Akademik TA ${academicYear} (${semester})`;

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
          LAPORAN PELAKSANAAN SUPERVISI AKADEMIK
        </h1>
        <p className="text-xs font-bold uppercase tracking-wide text-black mt-0.5">
          PRA OBSERVASI, OBSERVASI, PASCA OBSERVASI
        </p>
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
          Pelaksanaan supervisi akademik merupakan tahap implementasi dari program perencanaan supervisi yang telah disusun sebelumnya. Kegiatan ini bertujuan untuk memperoleh data faktual mengenai praktik pembelajaran di kelas sebagai dasar pembinaan profesional pendidik. Supervisi akademik dilaksanakan dengan pendekatan Pembelajaran Mendalam (PM) dan integrasi Koding dan Kecerdasan Artifisial (KKA), serta menggunakan pendekatan coaching yang menekankan dialog reflektif.
        </p>
      </div>

      {/* B. TUJUAN SUPERVISI AKADEMIK */}
      <div className="mb-4">
        <h3 className="font-bold text-[11px] uppercase mb-1">B. Tujuan Supervisi Akademik</h3>
        <ol className="list-decimal pl-6 space-y-0.5 text-[11px] leading-relaxed">
          <li>Mengumpulkan data nyata praktik pembelajaran di kelas</li>
          <li>Mengidentifikasi keterlaksanaan Pembelajaran Mendalam (PM)</li>
          <li>Mengidentifikasi integrasi KKA dalam pembelajaran</li>
          <li>Memberikan umpan balik konstruktif kepada pendidik</li>
          <li>Menyusun dasar evaluasi, refleksi, dan tindak lanjut</li>
        </ol>
      </div>

      {/* C. SASARAN */}
      <div className="mb-4 text-justify">
        <h3 className="font-bold text-[11px] uppercase mb-1">C. Sasaran</h3>
        <p className="text-[11px] leading-relaxed">
          Seluruh guru {schoolName} sesuai program supervisi akademik.
        </p>
      </div>

      {/* D. WAKTU DAN TEMPAT */}
      <div className="mb-4">
        <h3 className="font-bold text-[11px] uppercase mb-1">D. Waktu Dan Tempat</h3>
        <ol className="list-decimal pl-6 space-y-0.5 text-[11px] leading-relaxed">
          <li>Waktu : Semester {semester} Tahun Pelajaran {academicYear}</li>
          <li>Tempat : Kelas masing-masing guru</li>
        </ol>
      </div>

      {/* E. JADWAL PELAKSANAAN SUPERVISI AKADEMIK */}
      <div className="mb-6">
        <h3 className="font-bold text-[11px] uppercase mb-1.5">E. Jadwal Pelaksanaan Supervisi Akademik</h3>
        <div className="overflow-x-auto print:overflow-visible">
          <table className={`w-full border-collapse border border-black table-fixed ${isPortrait ? "text-[9px]" : "text-[10px]"}`}>
            <thead>
              <tr className="bg-gray-100 font-bold text-center">
                <th className="border border-black px-1 py-1.5 w-[5%]">No</th>
                <th className="border border-black px-1.5 py-1.5 w-[20%]">Nama Pendidik</th>
                <th className="border border-black px-1.5 py-1.5 w-[10%]">Kelas</th>
                <th className="border border-black px-1.5 py-1.5 w-[20%]">Hari/Tanggal</th>
                <th className="border border-black px-1.5 py-1.5 w-[15%]">Jam</th>
                <th className="border border-black px-1.5 py-1.5 w-[22%]">Fokus Supervisi</th>
                <th className="border border-black px-1.5 py-1.5 w-[8%]">Status</th>
              </tr>
            </thead>
            <tbody>
              {scheduleItems.map((s) => (
                <tr key={s.no} className="hover:bg-gray-50/50">
                  <td className="border border-black px-1 py-1 text-center font-bold">{s.no}</td>
                  <td className="border border-black px-1.5 py-1 font-semibold">{s.teacher_name}</td>
                  <td className="border border-black px-1 py-1 text-center font-medium">
                    {s.class_name} <br /><span className="text-[8px] text-gray-700">({s.subject})</span>
                  </td>
                  <td className="border border-black px-1.5 py-1 text-center">{s.day_date}</td>
                  <td className="border border-black px-1.5 py-1 text-center">{s.time_slot}</td>
                  <td className="border border-black px-1.5 py-1 text-justify">{s.focus_area}</td>
                  <td className="border border-black px-1 py-1 text-center font-bold text-emerald-800">
                    {s.status === "Selesai" || s.status === "completed" ? "✔" : s.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[9.5px] text-gray-600 italic mt-1 pl-1">
          Keterangan: Jadwal disusun berdasarkan kesepakatan pada tahap pra-observasi dan menyesuaikan jadwal pembelajaran guru.
        </p>
      </div>

      {/* F. HASIL PELAKSANAAN SUPERVISI AKADEMIK */}
      <div className="mb-6">
        <h3 className="font-bold text-[11px] uppercase mb-1.5">F. Hasil Pelaksanaan Supervisi Akademik</h3>
        <div className="overflow-x-auto print:overflow-visible">
          <table className={`w-full border-collapse border border-black table-fixed ${isPortrait ? "text-[8.5px]" : "text-[9.5px]"}`}>
            <thead>
              <tr className="bg-gray-100 font-bold text-center">
                <th className="border border-black px-1.5 py-1.5 w-[20%]">Nama Pendidik</th>
                <th className="border border-black px-1.5 py-1.5 w-[26%]">Pra-Observasi</th>
                <th className="border border-black px-1.5 py-1.5 w-[27%]">Observasi Pembelajaran</th>
                <th className="border border-black px-1.5 py-1.5 w-[27%]">Pasca-Observasi</th>
              </tr>
            </thead>
            <tbody>
              {resultItems.map((r) => (
                <tr key={r.no} className="align-top hover:bg-gray-50/50">
                  <td className="border border-black px-1.5 py-1 font-semibold">
                    {r.teacher_name}
                    <div className="text-[8px] font-normal text-gray-700 mt-0.5">
                      {r.class_name} ({r.subject})
                    </div>
                  </td>
                  
                  {/* Pra-Observasi */}
                  <td className="border border-black px-1.5 py-1 text-justify space-y-1">
                    <p><strong>Kegiatan:</strong> {r.pra_observasi.kegiatan}</p>
                    <p><strong>Hasil:</strong> {r.pra_observasi.hasil}</p>
                    <p><strong>Kesepakatan:</strong> {r.pra_observasi.kesepakatan}</p>
                  </td>

                  {/* Observasi */}
                  <td className="border border-black px-1.5 py-1 text-justify space-y-1">
                    <p><strong>Kegiatan:</strong> {r.observasi.kegiatan}</p>
                    <p><strong>Hasil:</strong> {r.observasi.hasil}</p>
                    <p><strong>Kekuatan:</strong> {r.observasi.kekuatan}</p>
                    <p><strong>Area Pengembangan:</strong> {r.observasi.area_pengembangan}</p>
                  </td>

                  {/* Pasca-Observasi */}
                  <td className="border border-black px-1.5 py-1 text-justify space-y-1">
                    <p><strong>Kegiatan:</strong> {r.pasca_observasi.kegiatan}</p>
                    <p><strong>Hasil Refleksi:</strong> {r.pasca_observasi.hasil_refleksi}</p>
                    <p><strong>Umpan Balik KS:</strong> {r.pasca_observasi.umpan_balik_ks}</p>
                    <p><strong>Solusi:</strong> {r.pasca_observasi.solusi}</p>
                    <p><strong>Tindak Lanjut:</strong> {r.pasca_observasi.tindak_lanjut}</p>
                  </td>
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
          Secara keseluruhan pelaksanaan supervisi akademik telah berjalan sesuai tahapan pra-observasi, observasi, dan pasca-observasi secara sistematis. Hasil supervisi menunjukkan bahwa pembelajaran sudah berjalan baik, namun masih perlu penguatan pada:
        </p>
        <ol className="list-decimal pl-8 space-y-0.5 text-[11px] mt-1">
          <li>Keterlibatan murid</li>
          <li>Strategi pembelajaran aktif</li>
          <li>Refleksi pembelajaran</li>
          <li>Integrasi KKA</li>
        </ol>
        <p className="text-[11px] leading-relaxed indent-6 mt-1">
          Data hasil supervisi ini menjadi dasar dalam penyusunan evaluasi, refleksi, dan tindak lanjut untuk peningkatan kualitas pembelajaran.
        </p>
      </div>

      {/* H. PENUTUP */}
      <div className="mb-6 text-justify avoid-break-inside">
        <h3 className="font-bold text-[11px] uppercase mb-1">H. Penutup</h3>
        <p className="text-[11px] leading-relaxed indent-6">
          Laporan ini disusun sebagai dokumentasi pelaksanaan supervisi akademik dan sebagai dasar pengambilan keputusan dalam peningkatan mutu pembelajaran. Melalui supervisi akademik berbasis coaching dan Pembelajaran Mendalam, diharapkan terjadi peningkatan kualitas pembelajaran yang berdampak pada pengalaman belajar murid secara nyata. Semua dokumen kegiatan pra observasi, observasi dan pasca observasi ada pada lampiran di laporan ini.
        </p>
      </div>

      {/* TANDA TANGAN (PERSIS FORMAT TEMPLATE D:\PROJECT\MINDASIH\LAPORAN PELAKSANAAN SUPERVISI AKADEMIK.pdf) */}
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
