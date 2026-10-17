"use client";

import React, { useEffect } from "react";
import { formatHeadmasterFormalName, setDocumentPrintTitle } from "@/lib/print-helpers";
import { LESSON_PLAN_PPB_ASPECTS, INSTRUMENT_2_ASPECTS } from "@/types/lesson-plan-analysis";
import { MASTER_DEEP_LEARNING_PRINCIPLES, MASTER_DEEP_LEARNING_EXPERIENCE } from "@/types/classroom-observation";

export type BlankInstrumentType = "all" | "instrumen1" | "instrumen2" | "instrumen3" | "instrumen4";

export interface PrefilledTeacherInfo {
  teacher_name?: string;
  teacher_nip?: string;
  subject?: string;
  class_name?: string;
  observation_date?: string;
  time_slot?: string;
}

interface BlankSupervisionInstrumentPrintDocumentProps {
  instrumentType: BlankInstrumentType;
  appConfig?: any;
  academicYear?: string;
  semester?: string;
  prefilled?: PrefilledTeacherInfo | null;
}

export default function BlankSupervisionInstrumentPrintDocument({
  instrumentType = "all",
  appConfig,
  academicYear = "2026/2027",
  semester = "Ganjil",
  prefilled,
}: BlankSupervisionInstrumentPrintDocumentProps) {
  const schoolName = appConfig?.school_name || "SMA NEGERI 1 SUMBERASIH";
  const schoolLogo = appConfig?.school_logo_url || appConfig?.app_logo_url || null;
  const schoolAddress =
    appConfig?.school_address ||
    "Jl. Raya Probolinggo - Surabaya KM. 08, Kec. Sumberasih, Kab. Probolinggo";
  const headmasterName = formatHeadmasterFormalName(
    appConfig?.headmaster_name || "Muhlas Fauzi, S.Pd., M.Pd"
  );
  const headmasterNip = appConfig?.headmaster_nip || "19770214 201001 1 013";

  const teacherNameDisplay = prefilled?.teacher_name || "";
  const teacherNipDisplay = prefilled?.teacher_nip || "";
  const subjectDisplay = prefilled?.subject || "";
  const classDisplay = prefilled?.class_name || "";
  const dateDisplay = prefilled?.observation_date
    ? new Date(prefilled.observation_date).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";
  const timeDisplay = prefilled?.time_slot || "";

  useEffect(() => {
    if (typeof document !== "undefined") {
      let docCode = "blanko_supervisi";
      if (instrumentType === "instrumen1") docCode = "blanko_telaah_rpp_ppb";
      else if (instrumentType === "instrumen2") docCode = "blanko_telaah_rpp_deep_learning";
      else if (instrumentType === "instrumen3") docCode = "blanko_observasi_prinsip_deep_learning";
      else if (instrumentType === "instrumen4") docCode = "blanko_observasi_pengalaman_belajar";
      else if (instrumentType === "all") docCode = "bundel_blanko_supervisi_akademik_1-4";

      const targetLabel = teacherNameDisplay
        ? teacherNameDisplay.replace(/[^a-zA-Z0-9]/g, "_")
        : schoolName.replace(/[^a-zA-Z0-9]/g, "_");
      setDocumentPrintTitle(docCode, targetLabel);
    }
  }, [instrumentType, teacherNameDisplay, schoolName]);

  // Helper untuk render KOP RESMI SEKOLAH KEDINASAN
  const renderKopSekolah = () => (
    <div className="relative flex items-center justify-between pb-2 avoid-break-inside text-[11px] sm:text-[12px] font-serif">
      {schoolLogo ? (
        <img
          src={schoolLogo}
          alt="Logo Sekolah"
          className="w-16 h-16 sm:w-20 sm:h-20 object-contain flex-shrink-0 absolute left-0 top-1/2 -translate-y-1/2"
        />
      ) : (
        <div className="w-16 h-16 border border-gray-400 flex items-center justify-center text-[10px] text-gray-500 flex-shrink-0 absolute left-0 top-1/2 -translate-y-1/2 font-sans">
          LOGO
        </div>
      )}
      <div className="w-full text-center px-16 sm:px-20 text-[11px] sm:text-[12px] leading-tight">
        <p className="text-[12px] sm:text-[13px] uppercase tracking-wider font-semibold text-black leading-tight">
          Pemerintah Provinsi Jawa Timur
        </p>
        <p className="text-[12px] sm:text-[13px] uppercase tracking-wider font-semibold text-black leading-tight">
          Dinas Pendidikan
        </p>
        <h2 className="text-[14px] sm:text-[16px] font-bold uppercase tracking-wide my-0.5 text-black leading-tight">
          {schoolName}
        </h2>
        <p className="text-[10px] sm:text-[11px] text-gray-800 leading-snug">
          {schoolAddress}
        </p>
      </div>
    </div>
  );

  // Garis Ganda Standar Surat Kedinasan
  const renderGarisGanda = () => (
    <>
      <div className="border-b-[3px] border-black mt-1 avoid-break-inside"></div>
      <div className="border-b border-black mt-[2px] mb-4 avoid-break-inside"></div>
    </>
  );

  // Helper render Identitas Kosong / Terisi Sebagian
  const renderIdentitas = (jenisInstrumen: string) => (
    <div className="mb-4 text-[11px] print:text-[10.5px] leading-relaxed avoid-break-inside">
      <div className="font-bold uppercase tracking-wider text-[11px] mb-1.5 pb-0.5 border-b border-gray-300">
        A. Identitas Supervisi
      </div>
      <table className="w-full border-collapse">
        <tbody>
          <tr>
            <td className="w-48 py-0.5 font-medium text-black">1. Nama Sekolah</td>
            <td className="w-3 py-0.5">:</td>
            <td className="py-0.5 font-bold uppercase text-black">{schoolName}</td>
          </tr>
          <tr>
            <td className="py-0.5 font-medium text-black">2. Nama Guru</td>
            <td className="py-0.5">:</td>
            <td className="py-0.5 text-black">
              {teacherNameDisplay ? (
                <span className="font-bold">{teacherNameDisplay}</span>
              ) : (
                <span className="tracking-widest text-gray-500">
                  .........................................................................................................
                </span>
              )}
            </td>
          </tr>
          <tr>
            <td className="py-0.5 font-medium text-black">3. NIP / NUPTK</td>
            <td className="py-0.5">:</td>
            <td className="py-0.5 text-black">
              {teacherNipDisplay || (
                <span className="tracking-widest text-gray-500">
                  .........................................................................................................
                </span>
              )}
            </td>
          </tr>
          <tr>
            <td className="py-0.5 font-medium text-black">4. Mata Pelajaran</td>
            <td className="py-0.5">:</td>
            <td className="py-0.5 text-black">
              {subjectDisplay || (
                <span className="tracking-widest text-gray-500">
                  .........................................................................................................
                </span>
              )}
            </td>
          </tr>
          <tr>
            <td className="py-0.5 font-medium text-black">5. Kelas / Fase / Semester</td>
            <td className="py-0.5">:</td>
            <td className="py-0.5 text-black">
              {classDisplay ? (
                <span>
                  {classDisplay} / Semester {semester} (TA {academicYear})
                </span>
              ) : (
                <span className="tracking-widest text-gray-500">
                  .........................................................................................................
                </span>
              )}
            </td>
          </tr>
          <tr>
            <td className="py-0.5 font-medium text-black">6. Hari, Tanggal Pelaksanaan</td>
            <td className="py-0.5">:</td>
            <td className="py-0.5 text-black">
              {dateDisplay || (
                <span className="tracking-widest text-gray-500">
                  .........................................................................................................
                </span>
              )}
            </td>
          </tr>
          <tr>
            <td className="py-0.5 font-medium text-black">7. Jam Ke / Alokasi Waktu</td>
            <td className="py-0.5">:</td>
            <td className="py-0.5 text-black">
              {timeDisplay || (
                <span className="tracking-widest text-gray-500">
                  .........................................................................................................
                </span>
              )}
            </td>
          </tr>
          <tr>
            <td className="py-0.5 font-medium text-black">8. Nama Supervisor / Asesor</td>
            <td className="py-0.5">:</td>
            <td className="py-0.5 font-semibold text-black">{headmasterName}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );

  // Helper render Lembar Tanda Tangan
  const renderTandaTangan = (labelTtdGuru: string = "Guru yang Disupervisi") => (
    <div className="mt-6 avoid-break-inside text-[11px] print:text-[10.5px]">
      <table className="w-full text-center border-collapse">
        <tbody>
          <tr>
            <td className="w-1/2 align-top pb-1">
              Mengetahui,<br />
              {labelTtdGuru}
            </td>
            <td className="w-1/2 align-top pb-1">
              Sumberasih, {dateDisplay || "......................................."} 20...<br />
              Kepala Sekolah / Supervisor
            </td>
          </tr>
          <tr>
            <td className="h-20 align-bottom">
              <div className="font-bold underline uppercase">
                {teacherNameDisplay || "........................................................"}
              </div>
              <div>NIP. {teacherNipDisplay || "................................................"}</div>
            </td>
            <td className="h-20 align-bottom">
              <div className="font-bold underline uppercase">{headmasterName}</div>
              <div>NIP. {headmasterNip}</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );

  return (
    <div
      className="w-full max-w-[210mm] mx-auto bg-white text-black p-6 sm:p-10 leading-normal text-[11px] print:p-0 print:m-0 print:max-w-none print:shadow-none print:w-full font-serif"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      {/* CSS Print Styles khusus A4 Portrait */}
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
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            color: black !important;
            font-family: 'Times New Roman', Times, serif !important;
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
            page-break-inside: auto !important;
            break-inside: auto !important;
          }
          td, th {
            word-break: break-word !important;
            overflow-wrap: break-word !important;
            border-color: #000 !important;
          }
          .avoid-break-inside {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          .page-break-after {
            page-break-after: always !important;
            break-after: page !important;
          }
        }
      `,
        }}
      />

      {/* ========================================================================= */}
      {/* 1. INSTRUMEN 1: TELAAH RPP / MODUL AJAR (INTEGRASI POLA PIKIR BERTUMBUH)   */}
      {/* ========================================================================= */}
      {(instrumentType === "all" || instrumentType === "instrumen1") && (
        <div className={`blank-instrument-section ${instrumentType === "all" ? "page-break-after" : ""}`}>
          {renderKopSekolah()}
          {renderGarisGanda()}

          {/* Judul Instrumen */}
          <div className="text-center mb-4 avoid-break-inside">
            <h1 className="text-[13px] sm:text-[14px] font-bold uppercase tracking-wide text-black">
              INSTRUMEN TELAAH PERENCANAAN PEMBELAJARAN (RPP / MODUL AJAR)
            </h1>
            <p className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-wider text-black mt-0.5">
              INTEGRASI POLA PIKIR BERTUMBUH (GROWTH MINDSET)
            </p>
            <p className="text-[10px] text-gray-700 italic">
              Tahun Ajaran {academicYear} &bull; Semester {semester}
            </p>
          </div>

          {renderIdentitas("RPP")}

          {/* Petunjuk Pengisian */}
          <div className="mb-3 text-[10.5px] avoid-break-inside bg-slate-50 print:bg-transparent p-2 border border-gray-300 rounded">
            <strong>Petunjuk Pengisian:</strong>
            <ol className="list-decimal pl-4 mt-0.5 space-y-0.5 text-gray-800">
              <li>Cermati dokumen RPP / Modul Ajar yang disusun oleh guru.</li>
              <li>
                Berikan tanda centang (✓) pada kolom <strong>Ada</strong> atau <strong>Tidak</strong> sesuai keterpenuhan
                indikator.
              </li>
              <li>
                Tuliskan <strong>Bukti Kutipan Kalimat</strong> pada modul ajar yang mencerminkan indikator tersebut.
              </li>
              <li>
                Berikan <strong>Catatan Kritis & Saran Perbaikan</strong> untuk penyempurnaan kualitas perencanaan.
              </li>
            </ol>
          </div>

          {/* Tabel Butir Instrumen 1 */}
          <div className="mb-4">
            <div className="font-bold uppercase tracking-wider text-[11px] mb-1.5 pb-0.5 border-b border-gray-300">
              B. Butir Penelaahan RPP / Modul Ajar
            </div>
            <table className="w-full border-collapse border border-black text-[10.5px] print:text-[10px]">
              <thead>
                <tr className="bg-slate-100 print:bg-transparent text-center font-bold">
                  <th className="border border-black px-1.5 py-2 w-[5%]">No</th>
                  <th className="border border-black px-2 py-2 w-[42%] text-left">
                    Aspek Penelaahan Pola Pikir Bertumbuh (PPB)
                  </th>
                  <th className="border border-black px-1 py-2 w-[7%]">Ada</th>
                  <th className="border border-black px-1 py-2 w-[7%]">Tdk</th>
                  <th className="border border-black px-2 py-2 w-[21%]">
                    Bukti Kalimat dalam RPP / Modul
                  </th>
                  <th className="border border-black px-2 py-2 w-[18%]">
                    Catatan Kritis & Saran
                  </th>
                </tr>
              </thead>
              <tbody>
                {LESSON_PLAN_PPB_ASPECTS.map((aspect) => (
                  <tr key={aspect.number} className="align-top">
                    <td className="border border-black px-1.5 py-2 text-center font-bold">
                      {aspect.number}
                    </td>
                    <td className="border border-black px-2 py-2 leading-relaxed">
                      {aspect.aspect}
                    </td>
                    <td className="border border-black px-1 py-2 text-center">
                      <div className="w-4 h-4 mx-auto border border-gray-400 rounded-sm"></div>
                    </td>
                    <td className="border border-black px-1 py-2 text-center">
                      <div className="w-4 h-4 mx-auto border border-gray-400 rounded-sm"></div>
                    </td>
                    <td className="border border-black px-2 py-2">
                      <div className="h-10 border-b border-dotted border-gray-300"></div>
                    </td>
                    <td className="border border-black px-2 py-2">
                      <div className="h-10 border-b border-dotted border-gray-300"></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Catatan Kritis / Rekomendasi Umum */}
          <div className="avoid-break-inside mb-4 p-3 border border-black rounded text-[10.5px]">
            <div className="font-bold mb-1">C. Catatan Kritis & Rekomendasi Umum Supervisor:</div>
            <div className="space-y-3 pt-1 text-gray-500">
              <div className="border-b border-dotted border-gray-400 h-4"></div>
              <div className="border-b border-dotted border-gray-400 h-4"></div>
              <div className="border-b border-dotted border-gray-400 h-4"></div>
              <div className="border-b border-dotted border-gray-400 h-4"></div>
            </div>
            <div className="mt-3 flex items-center justify-between text-[10px] text-gray-700">
              <div>
                <strong>Kesimpulan Status Dokumen:</strong> [ ] Diterima / Siap Digunakan &nbsp;&nbsp; [ ] Perlu Revisi
              </div>
            </div>
          </div>

          {renderTandaTangan("Guru Penyusun RPP")}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. INSTRUMEN 2: TELAAH PERENCANAAN PEMBELAJARAN MENDALAM (DEEP LEARNING)  */}
      {/* ========================================================================= */}
      {(instrumentType === "all" || instrumentType === "instrumen2") && (
        <div className={`blank-instrument-section ${instrumentType === "all" ? "page-break-after" : ""}`}>
          {renderKopSekolah()}
          {renderGarisGanda()}

          {/* Judul Instrumen */}
          <div className="text-center mb-4 avoid-break-inside">
            <h1 className="text-[13px] sm:text-[14px] font-bold uppercase tracking-wide text-black">
              INSTRUMEN TELAAH PERENCANAAN PEMBELAJARAN MENDALAM (DEEP LEARNING)
            </h1>
            <p className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-wider text-black mt-0.5">
              KESELARASAN 8 DIMENSI PROFIL LULUSAN & PENGALAMAN BELAJAR
            </p>
            <p className="text-[10px] text-gray-700 italic">
              Tahun Ajaran {academicYear} &bull; Semester {semester}
            </p>
          </div>

          {renderIdentitas("Deep Learning")}

          {/* Rubrik Penskoran */}
          <div className="mb-3 text-[10.5px] avoid-break-inside bg-slate-50 print:bg-transparent p-2 border border-gray-300 rounded">
            <strong>Petunjuk Skala Nilai (0 - 4):</strong>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 mt-1 text-[10px] text-gray-800">
              <div>
                <strong>Skor 4:</strong> Sangat Baik (Lengkap & Jelas)
              </div>
              <div>
                <strong>Skor 3:</strong> Baik (Tampak Sebagian Besar)
              </div>
              <div>
                <strong>Skor 2:</strong> Cukup (Kurang Konsisten)
              </div>
              <div>
                <strong>Skor 1:</strong> Kurang (Belum Terlihat Jelas)
              </div>
              <div>
                <strong>Skor 0:</strong> Tidak Tampak Sama Sekali
              </div>
            </div>
          </div>

          {/* Tabel Butir Instrumen 2 */}
          <div className="mb-4">
            <div className="font-bold uppercase tracking-wider text-[11px] mb-1.5 pb-0.5 border-b border-gray-300">
              B. Aspek Penilaian Pembelajaran Mendalam
            </div>
            <table className="w-full border-collapse border border-black text-[10px]">
              <thead>
                <tr className="bg-slate-100 print:bg-transparent text-center font-bold">
                  <th className="border border-black px-1.5 py-2 w-[4%]">No</th>
                  <th className="border border-black px-2 py-2 w-[22%] text-left">Aspek / Komponen</th>
                  <th className="border border-black px-2 py-2 w-[40%] text-left">Indikator Telaah</th>
                  <th className="border border-black px-1 py-1 w-[16%]">
                    Skor Nilai
                    <div className="grid grid-cols-5 text-[9px] mt-1 border-t border-black font-semibold">
                      <div>0</div>
                      <div>1</div>
                      <div>2</div>
                      <div>3</div>
                      <div>4</div>
                    </div>
                  </th>
                  <th className="border border-black px-2 py-2 w-[18%]">Catatan Kritis</th>
                </tr>
              </thead>
              <tbody>
                {INSTRUMENT_2_ASPECTS.map((aspect) => (
                  <tr key={aspect.item_no} className="align-top">
                    <td className="border border-black px-1 py-1.5 text-center font-bold">
                      {aspect.item_no}
                    </td>
                    <td className="border border-black px-2 py-1.5 font-semibold text-gray-900">
                      {aspect.title}
                    </td>
                    <td className="border border-black px-2 py-1.5 leading-relaxed">
                      {aspect.text}
                    </td>
                    <td className="border border-black px-1 py-1.5">
                      <div className="grid grid-cols-5 gap-1 text-center h-full pt-1">
                        <div className="w-3.5 h-3.5 mx-auto border border-gray-400 rounded-sm"></div>
                        <div className="w-3.5 h-3.5 mx-auto border border-gray-400 rounded-sm"></div>
                        <div className="w-3.5 h-3.5 mx-auto border border-gray-400 rounded-sm"></div>
                        <div className="w-3.5 h-3.5 mx-auto border border-gray-400 rounded-sm"></div>
                        <div className="w-3.5 h-3.5 mx-auto border border-gray-400 rounded-sm"></div>
                      </div>
                    </td>
                    <td className="border border-black px-2 py-1.5">
                      <div className="h-8 border-b border-dotted border-gray-300"></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Rekapitulasi Skor */}
          <div className="avoid-break-inside mb-4 p-3 border border-black rounded text-[10.5px]">
            <div className="font-bold mb-1.5">C. Rekapitulasi Hasil Penilaian:</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="border border-gray-300 p-2 rounded">
                <span className="text-[10px] text-gray-600 block">Total Skor Perolehan:</span>
                <span className="font-bold text-sm">............ / 44</span>
              </div>
              <div className="border border-gray-300 p-2 rounded">
                <span className="text-[10px] text-gray-600 block">Nilai Akhir (%):</span>
                <span className="font-bold text-sm">............ %</span>
              </div>
              <div className="border border-gray-300 p-2 rounded text-[10px]">
                <span className="text-[10px] text-gray-600 block">Kategori Predikat:</span>
                <div className="font-semibold text-gray-800 space-y-0.5 mt-0.5">
                  <div>[ ] Sangat Baik (&ge; 86%)</div>
                  <div>[ ] Baik (71% - 85%)</div>
                  <div>[ ] Cukup (56% - 70%)</div>
                  <div>[ ] Kurang (&lt; 56%)</div>
                </div>
              </div>
            </div>
            <div className="mt-3">
              <div className="font-bold text-[10px]">Saran / Rekomendasi Pengembangan:</div>
              <div className="border-b border-dotted border-gray-400 h-4 mt-1"></div>
              <div className="border-b border-dotted border-gray-400 h-4 mt-1"></div>
            </div>
          </div>

          {renderTandaTangan("Guru Mata Pelajaran")}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. INSTRUMEN 3: OBSERVASI KELAS (PRINSIP PEMBELAJARAN MENDALAM)            */}
      {/* ========================================================================= */}
      {(instrumentType === "all" || instrumentType === "instrumen3") && (
        <div className={`blank-instrument-section ${instrumentType === "all" ? "page-break-after" : ""}`}>
          {renderKopSekolah()}
          {renderGarisGanda()}

          {/* Judul Instrumen */}
          <div className="text-center mb-4 avoid-break-inside">
            <h1 className="text-[13px] sm:text-[14px] font-bold uppercase tracking-wide text-black">
              INSTRUMEN OBSERVASI PEMBELAJARAN DI KELAS
            </h1>
            <p className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-wider text-black mt-0.5">
              PRINSIP PEMBELAJARAN MENDALAM (DEEP LEARNING PRINCIPLES)
            </p>
            <p className="text-[10px] text-gray-700 italic">
              Dimensi Berkesadaran, Bermakna, dan Menggembirakan
            </p>
          </div>

          {renderIdentitas("Observasi Kelas - Prinsip")}

          {/* Petunjuk Pengisian */}
          <div className="mb-3 text-[10.5px] avoid-break-inside bg-slate-50 print:bg-transparent p-2 border border-gray-300 rounded">
            <strong>Petunjuk Pelaksanaan Observasi:</strong>
            <p className="mt-0.5 text-gray-800 text-[10px] leading-relaxed">
              Catat fakta riil tindakan konkret dan perkataan verbal guru yang tampak di dalam kelas selama proses
              pembelajaran berlangsung pada kolom yang disediakan.
            </p>
          </div>

          {/* Tabel Butir Instrumen 3 */}
          <div className="mb-4">
            <table className="w-full border-collapse border border-black text-[10px]">
              <thead>
                <tr className="bg-slate-100 print:bg-transparent text-center font-bold">
                  <th className="border border-black px-1.5 py-2 w-[4%]">No</th>
                  <th className="border border-black px-2 py-2 w-[38%] text-left">
                    Fokus Indikator Perilaku Guru
                  </th>
                  <th className="border border-black px-2 py-2 w-[25%] text-left">
                    Tindakan Guru yang Teramati
                  </th>
                  <th className="border border-black px-2 py-2 w-[25%] text-left">
                    Perkataan Guru yang Terdengar (Verbatim)
                  </th>
                  <th className="border border-black px-1 py-2 w-[8%]">Terlaksana</th>
                </tr>
              </thead>
              <tbody>
                {/* 1. Berkesadaran */}
                <tr className="bg-slate-50 print:bg-slate-100/60 font-bold">
                  <td colSpan={5} className="border border-black px-2 py-1.5 text-left text-indigo-950 uppercase text-[10px]">
                    A. Dimensi Berkesadaran ({MASTER_DEEP_LEARNING_PRINCIPLES.berkesadaran.question})
                  </td>
                </tr>
                {MASTER_DEEP_LEARNING_PRINCIPLES.berkesadaran.items.map((it) => (
                  <tr key={`berk-${it.item_no}`} className="align-top">
                    <td className="border border-black px-1 py-1.5 text-center font-semibold">
                      {it.item_no}
                    </td>
                    <td className="border border-black px-2 py-1.5 leading-relaxed">
                      {it.indicator}
                    </td>
                    <td className="border border-black px-2 py-1.5">
                      <div className="h-8 border-b border-dotted border-gray-300"></div>
                    </td>
                    <td className="border border-black px-2 py-1.5">
                      <div className="h-8 border-b border-dotted border-gray-300"></div>
                    </td>
                    <td className="border border-black px-1 py-1.5 text-center">
                      <div className="text-[9px] text-gray-500">[ ] Ya<br />[ ] Tdk</div>
                    </td>
                  </tr>
                ))}

                {/* 2. Bermakna */}
                <tr className="bg-slate-50 print:bg-slate-100/60 font-bold">
                  <td colSpan={5} className="border border-black px-2 py-1.5 text-left text-indigo-950 uppercase text-[10px]">
                    B. Dimensi Bermakna ({MASTER_DEEP_LEARNING_PRINCIPLES.bermakna.question})
                  </td>
                </tr>
                {MASTER_DEEP_LEARNING_PRINCIPLES.bermakna.items.map((it) => (
                  <tr key={`berm-${it.item_no}`} className="align-top">
                    <td className="border border-black px-1 py-1.5 text-center font-semibold">
                      {it.item_no}
                    </td>
                    <td className="border border-black px-2 py-1.5 leading-relaxed">
                      {it.indicator}
                    </td>
                    <td className="border border-black px-2 py-1.5">
                      <div className="h-8 border-b border-dotted border-gray-300"></div>
                    </td>
                    <td className="border border-black px-2 py-1.5">
                      <div className="h-8 border-b border-dotted border-gray-300"></div>
                    </td>
                    <td className="border border-black px-1 py-1.5 text-center">
                      <div className="text-[9px] text-gray-500">[ ] Ya<br />[ ] Tdk</div>
                    </td>
                  </tr>
                ))}

                {/* 3. Menggembirakan */}
                <tr className="bg-slate-50 print:bg-slate-100/60 font-bold">
                  <td colSpan={5} className="border border-black px-2 py-1.5 text-left text-indigo-950 uppercase text-[10px]">
                    C. Dimensi Menggembirakan ({MASTER_DEEP_LEARNING_PRINCIPLES.menggembirakan.question})
                  </td>
                </tr>
                {MASTER_DEEP_LEARNING_PRINCIPLES.menggembirakan.items.map((it) => (
                  <tr key={`gemb-${it.item_no}`} className="align-top">
                    <td className="border border-black px-1 py-1.5 text-center font-semibold">
                      {it.item_no}
                    </td>
                    <td className="border border-black px-2 py-1.5 leading-relaxed">
                      {it.indicator}
                    </td>
                    <td className="border border-black px-2 py-1.5">
                      <div className="h-8 border-b border-dotted border-gray-300"></div>
                    </td>
                    <td className="border border-black px-2 py-1.5">
                      <div className="h-8 border-b border-dotted border-gray-300"></div>
                    </td>
                    <td className="border border-black px-1 py-1.5 text-center">
                      <div className="text-[9px] text-gray-500">[ ] Ya<br />[ ] Tdk</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Catatan Lapangan Supervisor */}
          <div className="avoid-break-inside mb-4 p-3 border border-black rounded text-[10.5px]">
            <div className="font-bold mb-1">Catatan Refleksi Lapangan Supervisor:</div>
            <div className="space-y-3 pt-1 text-gray-500">
              <div className="border-b border-dotted border-gray-400 h-4"></div>
              <div className="border-b border-dotted border-gray-400 h-4"></div>
              <div className="border-b border-dotted border-gray-400 h-4"></div>
            </div>
          </div>

          {renderTandaTangan("Guru yang Diobservasi")}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. INSTRUMEN 4: OBSERVASI KELAS (PENGALAMAN BELAJAR MENDALAM)              */}
      {/* ========================================================================= */}
      {(instrumentType === "all" || instrumentType === "instrumen4") && (
        <div className="blank-instrument-section">
          {renderKopSekolah()}
          {renderGarisGanda()}

          {/* Judul Instrumen */}
          <div className="text-center mb-4 avoid-break-inside">
            <h1 className="text-[13px] sm:text-[14px] font-bold uppercase tracking-wide text-black">
              INSTRUMEN OBSERVASI PEMBELAJARAN DI KELAS
            </h1>
            <p className="text-[11px] sm:text-[12px] font-semibold uppercase tracking-wider text-black mt-0.5">
              PENGALAMAN BELAJAR MENDALAM (DEEP LEARNING EXPERIENCE)
            </p>
            <p className="text-[10px] text-gray-700 italic">
              Tahapan Pengalaman: Memahami, Mengaplikasi, dan Merefleksi
            </p>
          </div>

          {renderIdentitas("Observasi Kelas - Pengalaman")}

          {/* Petunjuk Pengisian */}
          <div className="mb-3 text-[10.5px] avoid-break-inside bg-slate-50 print:bg-transparent p-2 border border-gray-300 rounded">
            <strong>Petunjuk Pelaksanaan Observasi:</strong>
            <p className="mt-0.5 text-gray-800 text-[10px] leading-relaxed">
              Fokuskan pengamatan pada bagaimana fasilitasi guru mengarahkan murid untuk aktif mengalami proses kognitif
              dan reflektif pada tahapan Memahami, Mengaplikasikan, serta Merefleksikan materi.
            </p>
          </div>

          {/* Tabel Butir Instrumen 4 */}
          <div className="mb-4">
            <table className="w-full border-collapse border border-black text-[10px]">
              <thead>
                <tr className="bg-slate-100 print:bg-transparent text-center font-bold">
                  <th className="border border-black px-1.5 py-2 w-[4%]">No</th>
                  <th className="border border-black px-2 py-2 w-[38%] text-left">
                    Fokus Pengalaman Belajar Murid
                  </th>
                  <th className="border border-black px-2 py-2 w-[25%] text-left">
                    Tindakan Guru yang Teramati
                  </th>
                  <th className="border border-black px-2 py-2 w-[25%] text-left">
                    Perkataan Guru yang Terdengar (Verbatim)
                  </th>
                  <th className="border border-black px-1 py-2 w-[8%]">Terlaksana</th>
                </tr>
              </thead>
              <tbody>
                {/* 1. Memahami */}
                <tr className="bg-slate-50 print:bg-slate-100/60 font-bold">
                  <td colSpan={5} className="border border-black px-2 py-1.5 text-left text-teal-950 uppercase text-[10px]">
                    A. Pengalaman Belajar: MEMAHAMI ({MASTER_DEEP_LEARNING_EXPERIENCE.memahami.question})
                  </td>
                </tr>
                {MASTER_DEEP_LEARNING_EXPERIENCE.memahami.items.map((it) => (
                  <tr key={`p-mem-${it.item_no}`} className="align-top">
                    <td className="border border-black px-1 py-1.5 text-center font-semibold">
                      {it.item_no}
                    </td>
                    <td className="border border-black px-2 py-1.5 leading-relaxed">
                      {it.indicator}
                    </td>
                    <td className="border border-black px-2 py-1.5">
                      <div className="h-8 border-b border-dotted border-gray-300"></div>
                    </td>
                    <td className="border border-black px-2 py-1.5">
                      <div className="h-8 border-b border-dotted border-gray-300"></div>
                    </td>
                    <td className="border border-black px-1 py-1.5 text-center">
                      <div className="text-[9px] text-gray-500">[ ] Ya<br />[ ] Tdk</div>
                    </td>
                  </tr>
                ))}

                {/* 2. Mengaplikasi */}
                <tr className="bg-slate-50 print:bg-slate-100/60 font-bold">
                  <td colSpan={5} className="border border-black px-2 py-1.5 text-left text-teal-950 uppercase text-[10px]">
                    B. Pengalaman Belajar: MENGAPLIKASI ({MASTER_DEEP_LEARNING_EXPERIENCE.mengaplikasi.question})
                  </td>
                </tr>
                {MASTER_DEEP_LEARNING_EXPERIENCE.mengaplikasi.items.map((it) => (
                  <tr key={`p-app-${it.item_no}`} className="align-top">
                    <td className="border border-black px-1 py-1.5 text-center font-semibold">
                      {it.item_no}
                    </td>
                    <td className="border border-black px-2 py-1.5 leading-relaxed">
                      {it.indicator}
                    </td>
                    <td className="border border-black px-2 py-1.5">
                      <div className="h-8 border-b border-dotted border-gray-300"></div>
                    </td>
                    <td className="border border-black px-2 py-1.5">
                      <div className="h-8 border-b border-dotted border-gray-300"></div>
                    </td>
                    <td className="border border-black px-1 py-1.5 text-center">
                      <div className="text-[9px] text-gray-500">[ ] Ya<br />[ ] Tdk</div>
                    </td>
                  </tr>
                ))}

                {/* 3. Merefleksi */}
                <tr className="bg-slate-50 print:bg-slate-100/60 font-bold">
                  <td colSpan={5} className="border border-black px-2 py-1.5 text-left text-teal-950 uppercase text-[10px]">
                    C. Pengalaman Belajar: MEREFLEKSI ({MASTER_DEEP_LEARNING_EXPERIENCE.merefleksi.question})
                  </td>
                </tr>
                {MASTER_DEEP_LEARNING_EXPERIENCE.merefleksi.items.map((it) => (
                  <tr key={`p-ref-${it.item_no}`} className="align-top">
                    <td className="border border-black px-1 py-1.5 text-center font-semibold">
                      {it.item_no}
                    </td>
                    <td className="border border-black px-2 py-1.5 leading-relaxed">
                      {it.indicator}
                    </td>
                    <td className="border border-black px-2 py-1.5">
                      <div className="h-8 border-b border-dotted border-gray-300"></div>
                    </td>
                    <td className="border border-black px-2 py-1.5">
                      <div className="h-8 border-b border-dotted border-gray-300"></div>
                    </td>
                    <td className="border border-black px-1 py-1.5 text-center">
                      <div className="text-[9px] text-gray-500">[ ] Ya<br />[ ] Tdk</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Catatan Pasca Observasi & RTL */}
          <div className="avoid-break-inside mb-4 p-3 border border-black rounded text-[10.5px]">
            <div className="font-bold mb-1">Catatan Kesepakatan Tindak Lanjut Pasca Observasi:</div>
            <div className="space-y-3 pt-1 text-gray-500">
              <div className="border-b border-dotted border-gray-400 h-4"></div>
              <div className="border-b border-dotted border-gray-400 h-4"></div>
              <div className="border-b border-dotted border-gray-400 h-4"></div>
            </div>
          </div>

          {renderTandaTangan("Guru yang Diobservasi")}
        </div>
      )}
    </div>
  );
}
