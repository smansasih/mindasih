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
          LAPORAN PELAKSANAAN SUPERVISI AKADEMIK
        </h2>
        <p className="text-xs font-bold tracking-wide mt-0.5 uppercase">
          (PRA OBSERVASI, OBSERVASI, PASCA OBSERVASI)
        </p>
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
          Pelaksanaan supervisi akademik merupakan tahap implementasi dari program perencanaan supervisi yang telah disusun sebelumnya di {schoolName}. Kegiatan ini bertujuan untuk memperoleh data faktual mengenai praktik pembelajaran di kelas sebagai dasar pembinaan profesional pendidik. Supervisi akademik dilaksanakan dengan pendekatan Pembelajaran Mendalam (PM) dan integrasi Koding serta Kecerdasan Artifisial (KKA), serta menggunakan pendekatan coaching yang menekankan dialog reflektif, kesetaraan, dan kemitraan profesional antara kepala sekolah dan guru.
        </p>
      </div>

      {/* B. TUJUAN */}
      <div className="mb-4">
        <h3 className="font-bold text-xs uppercase mb-1">B. Tujuan Supervisi Akademik</h3>
        <ol className="list-decimal pl-5 space-y-0.5 text-[11px]">
          <li>Mengumpulkan data nyata praktik pembelajaran di ruang kelas secara objektif dan faktual.</li>
          <li>Mengidentifikasi keterlaksanaan prinsip Pembelajaran Mendalam (PM) berupa pengalaman berkesadaran, bermakna, dan menggembirakan.</li>
          <li>Mengidentifikasi integrasi literasi digital, KKA, dan pembiasaan berpikir kritis siswa.</li>
          <li>Memberikan umpan balik konstruktif dan apresiatif kepada pendidik untuk penguatan pedagogis.</li>
          <li>Menyusun dasar evaluasi, refleksi, dan rencana tindak lanjut (RTL) yang berkelanjutan.</li>
        </ol>
      </div>

      {/* C. SASARAN */}
      <div className="mb-4">
        <h3 className="font-bold text-xs uppercase mb-1">C. Sasaran</h3>
        <p className="text-[11px]">
          Seluruh guru {schoolName} sejumlah {scheduleItems.length} pendidik sesuai program supervisi akademik yang telah dijadwalkan pada semester {semester} Tahun Pelajaran {academicYear}.
        </p>
      </div>

      {/* D. WAKTU DAN TEMPAT */}
      <div className="mb-4">
        <h3 className="font-bold text-xs uppercase mb-1">D. Waktu Dan Tempat</h3>
        <div className="space-y-0.5 text-[11px] pl-2">
          <p><strong>1. Waktu:</strong> Semester {semester} Tahun Pelajaran {academicYear} (Periode Agustus - Oktober 2026)</p>
          <p><strong>2. Tempat:</strong> Ruang kelas masing-masing guru mata pelajaran di lingkungan {schoolName}</p>
        </div>
      </div>

      {/* E. JADWAL PELAKSANAAN SUPERVISI AKADEMIK */}
      <div className="mb-6">
        <h3 className="font-bold text-xs uppercase mb-1.5">E. Jadwal Pelaksanaan Supervisi Akademik</h3>
        <div className="overflow-x-auto print:overflow-visible">
          <table className={`w-full border-collapse border border-black table-fixed ${isPortrait ? "text-[9px]" : "text-[10px]"}`}>
            <thead>
              <tr className="bg-gray-100 font-bold text-center">
                <th className="border border-black px-1 py-1.5 w-[5%]">No</th>
                <th className="border border-black px-1.5 py-1.5 w-[20%]">Nama Pendidik</th>
                <th className="border border-black px-1.5 py-1.5 w-[14%]">Kelas & Mapel</th>
                <th className="border border-black px-1.5 py-1.5 w-[16%]">Hari/Tanggal</th>
                <th className="border border-black px-1.5 py-1.5 w-[15%]">Jam Efektif</th>
                <th className="border border-black px-1.5 py-1.5 w-[20%]">Fokus Supervisi</th>
                <th className="border border-black px-1.5 py-1.5 w-[10%]">Status</th>
              </tr>
            </thead>
            <tbody>
              {scheduleItems.map((s) => (
                <tr key={s.no} className="hover:bg-gray-50/50">
                  <td className="border border-black px-1 py-1 text-center font-bold">{s.no}</td>
                  <td className="border border-black px-1.5 py-1 font-semibold">{s.teacher_name}</td>
                  <td className="border border-black px-1 py-1 text-center font-medium">
                    {s.class_name} <br /><span className="text-[8.5px] text-gray-700">({s.subject})</span>
                  </td>
                  <td className="border border-black px-1.5 py-1 text-center">{s.day_date}</td>
                  <td className="border border-black px-1.5 py-1 text-center">{s.time_slot}</td>
                  <td className="border border-black px-1.5 py-1 text-justify">{s.focus_area}</td>
                  <td className="border border-black px-1 py-1 text-center font-bold text-emerald-800">
                    {s.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[9.5px] text-gray-600 italic mt-1 pl-1">
          Keterangan: Jadwal disusun berdasarkan kesepakatan pada tahap pra-observasi dan menyesuaikan jadwal pembelajaran aktif masing-masing guru.
        </p>
      </div>

      {/* F. HASIL PELAKSANAAN SUPERVISI AKADEMIK */}
      <div className="mb-6 page-break-before">
        <h3 className="font-bold text-xs uppercase mb-1.5">F. Hasil Pelaksanaan Supervisi Akademik pada Pendidik</h3>
        <p className="text-[10px] text-gray-700 mb-2">
          Rincian pelaksanaan tahapan supervisi siklus penuh (Pra-Observasi, Observasi Pembelajaran, dan Pasca-Observasi):
        </p>
        <div className="overflow-x-auto print:overflow-visible">
          <table className={`w-full border-collapse border border-black table-fixed ${isPortrait ? "text-[8.5px]" : "text-[9.5px]"}`}>
            <thead>
              <tr className="bg-gray-100 font-bold text-center">
                <th className="border border-black px-1 py-1.5 w-[4%]">No</th>
                <th className="border border-black px-1.5 py-1.5 w-[18%]">Nama Pendidik</th>
                <th className="border border-black px-1.5 py-1.5 w-[26%]">Pra-Observasi</th>
                <th className="border border-black px-1.5 py-1.5 w-[26%]">Observasi Pembelajaran</th>
                <th className="border border-black px-1.5 py-1.5 w-[26%]">Pasca-Observasi</th>
              </tr>
            </thead>
            <tbody>
              {resultItems.map((r) => (
                <tr key={r.no} className="align-top hover:bg-gray-50/50">
                  <td className="border border-black px-1 py-1 text-center font-bold">{r.no}</td>
                  <td className="border border-black px-1.5 py-1 font-semibold">
                    {r.teacher_name}
                    <div className="text-[8px] font-normal text-gray-700 mt-0.5">
                      {r.subject} - {r.class_name}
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
                    <p><strong>Solusi & Tindak Lanjut:</strong> {r.pasca_observasi.solusi} {r.pasca_observasi.tindak_lanjut}</p>
                  </td>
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
          Secara keseluruhan pelaksanaan supervisi akademik di {schoolName} telah berjalan sesuai tahapan pra-observasi, observasi, dan pasca-observasi secara sistematis, terukur, dan bermakna. Hasil supervisi menunjukkan bahwa praktik pembelajaran di kelas sudah terlaksana dengan sangat baik dan selaras dengan perencanaan modul ajar, namun tetap memerlukan penguatan berkelanjutan pada:
        </p>
        <ol className="list-decimal pl-8 space-y-0.5 text-[11px] mt-1">
          <li>Pemerataan keterlibatan aktif seluruh murid melalui diferensiasi proses dan peran penugasan yang jelas.</li>
          <li>Variasi strategi pembelajaran aktif dan penerapan pertanyaan pemantik bertingkat (HOTS).</li>
          <li>Penguatan sesi refleksi terstruktur dan bermakna di akhir kegiatan belajar mengajar.</li>
          <li>Optimalisasi integrasi literasi digital dan pemanfaatan perangkat teknologi secara aplikatif.</li>
        </ol>
        <p className="text-[11px] leading-relaxed indent-6 mt-1">
          Data hasil pelaksanaan supervisi ini menjadi fondasi utama dalam penyusunan evaluasi, refleksi, dan rencana tindak lanjut mutu sekolah.
        </p>
      </div>

      {/* H. PENUTUP */}
      <div className="mb-6 text-justify avoid-break-inside">
        <h3 className="font-bold text-xs uppercase mb-1">H. Penutup</h3>
        <p className="text-[11px] leading-relaxed indent-6">
          Laporan ini disusun sebagai dokumentasi resmi pelaksanaan supervisi akademik serta acuan pertimbangan dalam pembinaan profesional pendidik. Melalui supervisi berbasis coaching dan Pembelajaran Mendalam, diharapkan terjadi peningkatan mutu pembelajaran yang berdampak langsung pada murid. Seluruh bukti instrumen telaah dan observasi kelas terlampir secara lengkap.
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
