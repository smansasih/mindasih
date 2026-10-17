"use client";

import React, { useEffect, useState } from "react";
import { formatHeadmasterFormalName, setDocumentPrintTitle } from "@/lib/print-helpers";
import { PeerObservationRecord } from "@/types/peer-observation-and-reflection";
import {
  getAdminHeadmasterSignature,
  getTeacherSignature,
  generateDocumentSignatureQr,
} from "@/lib/documentSignature";

interface PeerObservationPrintDocumentProps {
  record: PeerObservationRecord;
  appConfig?: any;
  headmasterSignature?: string | null;
  observerSignature?: string | null;
  targetTeacherSignature?: string | null;
}

export default function PeerObservationPrintDocument({
  record,
  appConfig,
  headmasterSignature,
  observerSignature,
  targetTeacherSignature,
}: PeerObservationPrintDocumentProps) {
  const [computedHeadmasterSignature, setComputedHeadmasterSignature] = useState<string | null>(
    headmasterSignature || null
  );
  const [computedObserverSignature, setComputedObserverSignature] = useState<string | null>(
    observerSignature || null
  );
  const [computedTargetTeacherSignature, setComputedTargetTeacherSignature] = useState<string | null>(
    targetTeacherSignature || null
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
      const sanitizedName = (record.target_teacher_name || "guru").replace(/\s+/g, "_");
      setDocumentPrintTitle("observasi_teman_sejawat", sanitizedName);
    }
  }, [record.target_teacher_name]);

  // Load / Compute All Digital Signatures & Barcodes (Kepala Sekolah, Observer, & Guru Yang Dinilai)
  useEffect(() => {
    let isMounted = true;

    async function loadSignatures() {
      // 1. Kepala Sekolah Signature / QR Barcode
      if (headmasterSignature) {
        if (isMounted) setComputedHeadmasterSignature(headmasterSignature);
      } else {
        const adminSig = await getAdminHeadmasterSignature(appConfig?.school_id);
        if (adminSig) {
          if (isMounted) setComputedHeadmasterSignature(adminSig);
        } else {
          try {
            const qr = await generateDocumentSignatureQr({
              docId: `peer-obs-${record.id || "doc"}`,
              docType: "observasi_teman_sejawat",
              documentTitle: "Lembar Observasi Pembelajaran Oleh Teman Sejawat",
              signerRole: "headmaster",
              signerName: headmasterName,
              signerNip: headmasterNip,
              headmasterName,
              headmasterNip,
              teacherName: record.target_teacher_name,
              teacherNip: record.target_teacher_nip,
              subject: record.subject,
              className: record.class_name,
              schoolName,
              signedDate: record.observation_date || "2026-07-22",
            });
            if (isMounted) setComputedHeadmasterSignature(qr);
          } catch (err) {
            console.warn("Failed to generate headmaster signature QR:", err);
          }
        }
      }

      // 2. Observer (Penilai / Teman Sejawat) Signature / QR Barcode
      if (observerSignature) {
        if (isMounted) setComputedObserverSignature(observerSignature);
      } else {
        const existingObsSig = await getTeacherSignature(
          record.observer_user_id,
          record.observer_name,
          record.observer_nip
        );
        if (existingObsSig) {
          if (isMounted) setComputedObserverSignature(existingObsSig);
        } else {
          try {
            const qrObs = await generateDocumentSignatureQr({
              docId: `obs-${record.id || "doc"}`,
              docType: "observasi_teman_sejawat",
              documentTitle: "Lembar Observasi Pembelajaran Oleh Teman Sejawat",
              signerRole: "teacher",
              signerName: record.observer_name,
              signerNip: record.observer_nip,
              signerPosition: "Penilai / Teman Sejawat",
              teacherName: record.target_teacher_name,
              teacherNip: record.target_teacher_nip,
              subject: record.subject,
              className: record.class_name,
              headmasterName,
              headmasterNip,
              schoolName,
              signedDate: record.observation_date || "2026-07-22",
            });
            if (isMounted) setComputedObserverSignature(qrObs);
          } catch (err) {
            console.warn("Failed to generate observer signature QR:", err);
          }
        }
      }

      // 3. Guru yang Dinilai Signature / QR Barcode
      if (targetTeacherSignature) {
        if (isMounted) setComputedTargetTeacherSignature(targetTeacherSignature);
      } else {
        const existingTargetSig = await getTeacherSignature(
          record.target_teacher_id,
          record.target_teacher_name,
          record.target_teacher_nip
        );
        if (existingTargetSig) {
          if (isMounted) setComputedTargetTeacherSignature(existingTargetSig);
        } else {
          try {
            const qrTarget = await generateDocumentSignatureQr({
              docId: `target-${record.id || "doc"}`,
              docType: "observasi_teman_sejawat",
              documentTitle: "Lembar Observasi Pembelajaran Oleh Teman Sejawat",
              signerRole: "teacher",
              signerName: record.target_teacher_name,
              signerNip: record.target_teacher_nip,
              signerPosition: "Guru Yang Dinilai",
              teacherName: record.target_teacher_name,
              teacherNip: record.target_teacher_nip,
              subject: record.subject,
              className: record.class_name,
              headmasterName,
              headmasterNip,
              schoolName,
              signedDate: record.observation_date || "2026-07-22",
            });
            if (isMounted) setComputedTargetTeacherSignature(qrTarget);
          } catch (err) {
            console.warn("Failed to generate target teacher signature QR:", err);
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
    observerSignature,
    targetTeacherSignature,
    appConfig?.school_id,
    headmasterName,
    headmasterNip,
    schoolName,
    record.id,
    record.observation_date,
    record.observer_name,
    record.observer_nip,
    record.observer_user_id,
    record.target_teacher_name,
    record.target_teacher_nip,
    record.target_teacher_id,
    record.subject,
    record.class_name,
  ]);

  // Kelompokkan items berdasarkan kategori A, B, C
  const categoryA = record.items.filter((i) => i.category === "A. PENDAHULUAN");
  const categoryB = record.items.filter((i) => i.category === "B. KEGIATAN INTI");
  const categoryC = record.items.filter((i) => i.category === "C. PENUTUP");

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
          LEMBAR OBSERVASI PEMBELAJARAN
        </h2>
        <h3 className="text-xs font-bold uppercase tracking-wider">
          OLEH TEMAN SEJAWAT
        </h3>
      </div>

      {/* IDENTITAS OBSERVASI */}
      <div className="mb-4 text-[11px] leading-relaxed">
        <table className="w-full border-none">
          <tbody>
            <tr>
              <td className="w-36 py-0.5 font-medium">Nama Sekolah</td>
              <td className="w-4 py-0.5">:</td>
              <td className="py-0.5 font-bold">{schoolName}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium">Nama Guru (Yang Dinilai)</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5 font-bold">
                {record.target_teacher_name}{" "}
                {record.target_teacher_nip && record.target_teacher_nip !== "-" && (
                  <span className="font-normal text-[10px] text-gray-700">
                    (NIP. {record.target_teacher_nip})
                  </span>
                )}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium">Mata Pelajaran / Kelas</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5">
                {record.subject} / Kelas {record.class_name || "X"}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium">Hari / Tanggal</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5">{record.observation_date_formatted || record.observation_date}</td>
            </tr>
            <tr>
              <td className="py-0.5 font-medium">Penilai / Teman Sejawat</td>
              <td className="py-0.5">:</td>
              <td className="py-0.5 font-bold">
                {record.observer_name}{" "}
                {record.observer_nip && record.observer_nip !== "-" && (
                  <span className="font-normal text-[10px] text-gray-700">
                    (NIP. {record.observer_nip})
                  </span>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* TABEL ASPEK YANG DIAMATI */}
      <div className="mb-4">
        <table className="w-full border-collapse border border-black text-[10px] leading-tight text-left">
          <thead>
            <tr className="bg-slate-100 print:bg-slate-200 text-center font-bold">
              <th rowSpan={2} className="border border-black p-1.5 w-7">No</th>
              <th rowSpan={2} className="border border-black p-1.5 w-52">Aspek Yang diamati</th>
              <th colSpan={2} className="border border-black p-1.5 w-24 text-center">
                Kesesuaian dengan RPP
              </th>
              <th rowSpan={2} className="border border-black p-1.5">Saran / Hasil Diskusi / Refleksi</th>
            </tr>
            <tr className="bg-slate-100 print:bg-slate-200 text-center font-bold">
              <th className="border border-black p-1 w-12 text-center">Sesuai</th>
              <th className="border border-black p-1 w-12 text-center">Tidak Sesuai</th>
            </tr>
          </thead>
          <tbody>
            {/* A. PENDAHULUAN */}
            <tr className="bg-slate-50 font-bold">
              <td className="border border-black p-1.5 text-center">A</td>
              <td colSpan={4} className="border border-black p-1.5 uppercase tracking-wide">
                PENDAHULUAN
              </td>
            </tr>
            {categoryA.map((item, idx) => (
              <tr key={`cat-a-${idx}`}>
                <td className="border border-black p-1.5 text-center">{idx + 1}</td>
                <td className="border border-black p-1.5 font-medium">{item.aspect}</td>
                <td className="border border-black p-1.5 text-center font-bold">
                  {item.compliance === "sesuai" ? "✓" : ""}
                </td>
                <td className="border border-black p-1.5 text-center font-bold">
                  {item.compliance === "tidak_sesuai" ? "✓" : ""}
                </td>
                <td className="border border-black p-1.5 text-[9.5px] leading-snug">{item.notes}</td>
              </tr>
            ))}

            {/* B. KEGIATAN INTI */}
            <tr className="bg-slate-50 font-bold">
              <td className="border border-black p-1.5 text-center">B</td>
              <td colSpan={4} className="border border-black p-1.5 uppercase tracking-wide">
                KEGIATAN INTI
              </td>
            </tr>
            {categoryB.map((item, idx) => (
              <tr key={`cat-b-${idx}`}>
                <td className="border border-black p-1.5 text-center">{idx + 1}</td>
                <td className="border border-black p-1.5 font-medium">{item.aspect}</td>
                <td className="border border-black p-1.5 text-center font-bold">
                  {item.compliance === "sesuai" ? "✓" : ""}
                </td>
                <td className="border border-black p-1.5 text-center font-bold">
                  {item.compliance === "tidak_sesuai" ? "✓" : ""}
                </td>
                <td className="border border-black p-1.5 text-[9.5px] leading-snug">{item.notes}</td>
              </tr>
            ))}

            {/* C. PENUTUP */}
            <tr className="bg-slate-50 font-bold">
              <td className="border border-black p-1.5 text-center">C</td>
              <td colSpan={4} className="border border-black p-1.5 uppercase tracking-wide">
                PENUTUP
              </td>
            </tr>
            {categoryC.map((item, idx) => (
              <tr key={`cat-c-${idx}`}>
                <td className="border border-black p-1.5 text-center">{idx + 1}</td>
                <td className="border border-black p-1.5 font-medium">{item.aspect}</td>
                <td className="border border-black p-1.5 text-center font-bold">
                  {item.compliance === "sesuai" ? "✓" : ""}
                </td>
                <td className="border border-black p-1.5 text-center font-bold">
                  {item.compliance === "tidak_sesuai" ? "✓" : ""}
                </td>
                <td className="border border-black p-1.5 text-[9.5px] leading-snug">{item.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* SARAN TINDAK LANJUT SECARA UMUM */}
      <div className="mb-6 p-2.5 border border-black rounded-sm bg-slate-50/50">
        <p className="font-bold text-[10.5px] mb-1">Saran tindak lanjut secara umum :</p>
        <p className="text-[10px] leading-relaxed italic text-gray-900">
          {record.general_follow_up_advice ||
            "Pembelajaran berlangsung dengan sangat baik dan tertib sesuai perangkat Modul Ajar/RPP. Terus kembangkan diferensiasi proses dan penguatan literasi murid."}
        </p>
      </div>

      {/* LEMBAR PENGESAHAN TIGA PIHAK */}
      <div className="avoid-break-inside text-[10.5px]">
        <div className="text-right mb-2">
          <p>Sumberasih, {record.observation_date_formatted || record.observation_date || "22 Juli 2026"}</p>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center pt-1">
          {/* 1. Penilai / Teman Sejawat */}
          <div>
            <p className="font-medium mb-1">Penilai / Teman Sejawat,</p>
            <div className="h-20 flex items-center justify-center my-1">
              {computedObserverSignature ? (
                <img
                  src={computedObserverSignature}
                  alt="Tanda Tangan Barcode Penilai"
                  className="max-h-20 max-w-full object-contain mx-auto"
                />
              ) : (
                <div className="h-20"></div>
              )}
            </div>
            <p className="font-bold underline uppercase text-[10px]">{record.observer_name}</p>
            <p className="text-[9px]">NIP. {record.observer_nip || "-"}</p>
          </div>

          {/* 2. Guru yang Dinilai */}
          <div>
            <p className="font-medium mb-1">Guru Yang Dinilai,</p>
            <div className="h-20 flex items-center justify-center my-1">
              {computedTargetTeacherSignature ? (
                <img
                  src={computedTargetTeacherSignature}
                  alt="Tanda Tangan Barcode Guru yang Dinilai"
                  className="max-h-20 max-w-full object-contain mx-auto"
                />
              ) : (
                <div className="h-20"></div>
              )}
            </div>
            <p className="font-bold underline uppercase text-[10px]">{record.target_teacher_name}</p>
            <p className="text-[9px]">NIP. {record.target_teacher_nip || "-"}</p>
          </div>

          {/* 3. Mengetahui Kepala Sekolah */}
          <div>
            <p className="font-medium mb-1">Mengetahui,</p>
            <p className="font-bold text-[10px]">Kepala SMA Negeri 1 Sumberasih</p>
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
            <p className="font-bold underline uppercase text-[10px]">{headmasterName}</p>
            <p className="text-[9px]">NIP. {headmasterNip}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
