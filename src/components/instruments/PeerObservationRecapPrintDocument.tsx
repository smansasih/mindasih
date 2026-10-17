"use client";

import React, { useEffect, useState } from "react";
import { formatHeadmasterFormalName, setDocumentPrintTitle } from "@/lib/print-helpers";
import {
  PeerObservationAssignment,
  PeerObservationRecord,
} from "@/types/peer-observation-and-reflection";
import {
  getAdminHeadmasterSignature,
  generateDocumentSignatureQr,
} from "@/lib/documentSignature";

interface PeerObservationRecapPrintDocumentProps {
  assignments: PeerObservationAssignment[];
  records: PeerObservationRecord[];
  appConfig?: any;
  headmasterSignature?: string | null;
}

export default function PeerObservationRecapPrintDocument({
  assignments,
  records,
  appConfig,
  headmasterSignature,
}: PeerObservationRecapPrintDocumentProps) {
  const [computedHeadmasterSignature, setComputedHeadmasterSignature] = useState<string | null>(
    headmasterSignature || null
  );

  const schoolName = appConfig?.school_name || "SMA NEGERI 1 SUMBERASIH";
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
      setDocumentPrintTitle("rekapitulasi_observasi_teman_sejawat", "2026-2027");
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function loadHeadmasterSig() {
      if (headmasterSignature) {
        if (isMounted) setComputedHeadmasterSignature(headmasterSignature);
      } else {
        const adminSig = await getAdminHeadmasterSignature(appConfig?.school_id);
        if (adminSig) {
          if (isMounted) setComputedHeadmasterSignature(adminSig);
        } else {
          try {
            const qr = await generateDocumentSignatureQr({
              docId: `rekap-peer-obs-${assignments.length}`,
              docType: "rekapitulasi_observasi_sejawat",
              documentTitle: "Rekapitulasi Observasi Pembelajaran Oleh Teman Sejawat",
              signerRole: "headmaster",
              signerName: headmasterName,
              signerNip: headmasterNip,
              headmasterName,
              headmasterNip,
              schoolName,
              signedDate: "2026-07-30",
            });
            if (isMounted) setComputedHeadmasterSignature(qr);
          } catch (err) {
            console.warn("Failed to generate headmaster signature QR:", err);
          }
        }
      }
    }
    loadHeadmasterSig();
    return () => {
      isMounted = false;
    };
  }, [headmasterSignature, appConfig?.school_id, headmasterName, headmasterNip, schoolName, assignments.length]);

  const recordMap = new Map<string, PeerObservationRecord>();
  for (const r of records) {
    const key = `${r.observer_name.toLowerCase().trim()}:::${r.target_teacher_name.toLowerCase().trim()}`;
    recordMap.set(key, r);
  }

  return (
    <div
      className="w-full max-w-[297mm] mx-auto bg-white text-black p-6 sm:p-10 leading-normal text-[11px] print:p-0 print:m-0 print:max-w-none print:shadow-none print:w-full font-serif"
      style={{ fontFamily: '"Times New Roman", Times, serif' }}
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @media print {
          @page {
            size: A4 landscape;
            margin: 10mm 15mm 10mm 15mm;
          }
          html, body {
            background: white !important;
            color: black !important;
            font-family: 'Times New Roman', Times, serif !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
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
        <div className="w-full px-20 text-center">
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

      {/* JUDUL */}
      <div className="text-center mb-4 space-y-0.5">
        <h2 className="text-sm font-extrabold uppercase tracking-wide underline">
          REKAPITULASI PENUGASAN &amp; HASIL OBSERVASI PEMBELAJARAN OLEH TEMAN SEJAWAT
        </h2>
        <p className="text-xs font-bold uppercase">
          TAHUN AJARAN 2026/2027 &bull; SEMESTER GANJIL
        </p>
      </div>

      {/* TABEL REKAPITULASI */}
      <div className="mb-4 overflow-x-auto">
        <table className="w-full border-collapse border border-black text-[10px] leading-tight text-left">
          <thead>
            <tr className="bg-slate-100 print:bg-slate-200 text-center font-bold">
              <th className="border border-black p-1.5 w-7">No</th>
              <th className="border border-black p-1.5 w-44">Guru Pengamat (Observer)</th>
              <th className="border border-black p-1.5 w-44">Guru yang Dinilai</th>
              <th className="border border-black p-1.5 w-28">Mata Pelajaran</th>
              <th className="border border-black p-1.5 w-12 text-center">Kelas</th>
              <th className="border border-black p-1.5 w-28">Tanggal Observasi</th>
              <th className="border border-black p-1.5 w-20 text-center">Kesesuaian RPP</th>
              <th className="border border-black p-1.5">Saran &amp; Catatan Tindak Lanjut</th>
              <th className="border border-black p-1.5 w-20 text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {assignments.map((item, idx) => {
              const key = `${item.observer_name.toLowerCase().trim()}:::${item.target_teacher_name.toLowerCase().trim()}`;
              const rec = recordMap.get(key);
              const isDone = Boolean(rec);
              const sesuaiCount = rec?.items?.filter((i) => i.compliance === "sesuai").length || 0;
              const totalCount = rec?.items?.length || 11;

              return (
                <tr
                  key={item.id || idx}
                  className={`hover:bg-slate-50 ${idx % 2 === 1 ? "bg-slate-50/50" : "bg-white"}`}
                >
                  <td className="border border-black p-1.5 text-center font-bold">{idx + 1}</td>
                  <td className="border border-black p-1.5">
                    <div className="font-bold text-gray-900">{item.observer_name}</div>
                    <div className="text-[9px] text-gray-600 font-mono">NIP. {item.observer_nip || "-"}</div>
                  </td>
                  <td className="border border-black p-1.5">
                    <div className="font-bold text-gray-900">{item.target_teacher_name}</div>
                    <div className="text-[9px] text-gray-600 font-mono">NIP. {item.target_teacher_nip || "-"}</div>
                  </td>
                  <td className="border border-black p-1.5 font-medium">{item.target_subject}</td>
                  <td className="border border-black p-1.5 text-center font-bold">{item.target_class || "X"}</td>
                  <td className="border border-black p-1.5">{item.observation_date_formatted || item.observation_date}</td>
                  <td className="border border-black p-1.5 text-center">
                    {isDone ? (
                      <span className="font-bold text-emerald-800">
                        {sesuaiCount} / {totalCount} Sesuai
                      </span>
                    ) : (
                      <span className="text-gray-400 italic">Belum Mengisi</span>
                    )}
                  </td>
                  <td className="border border-black p-1.5 text-[9px] leading-snug">
                    {rec?.general_follow_up_advice ? (
                      <span className="line-clamp-2">{rec.general_follow_up_advice}</span>
                    ) : (
                      <span className="text-gray-400 italic">Menunggu penyerahan laporan observasi</span>
                    )}
                  </td>
                  <td className="border border-black p-1.5 text-center font-bold">
                    {isDone ? (
                      <span className="text-emerald-700 font-bold">Lengkap ✓</span>
                    ) : (
                      <span className="text-amber-700">Terjadwal</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* PENGESAHAN */}
      <div className="avoid-break-inside mt-6 text-[11px] print:text-[10.5px]">
        <div className="flex justify-end">
          <div className="w-72 text-center">
            <p className="mb-0.5">Ditetapkan di : Sumberasih</p>
            <p className="mb-1">Pada Tanggal : 30 Juli 2026</p>
            <p className="font-bold">Kepala SMA Negeri 1 Sumberasih,</p>

            <div className="h-20 flex items-center justify-center my-1">
              {computedHeadmasterSignature ? (
                <img
                  src={computedHeadmasterSignature}
                  alt="Tanda Tangan / Barcode Kepala Sekolah"
                  className="max-h-20 max-w-full object-contain mx-auto"
                />
              ) : (
                <div className="h-20"></div>
              )}
            </div>

            <p className="font-bold underline uppercase text-xs">{headmasterName}</p>
            <p className="text-[10px]">NIP. {headmasterNip}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
