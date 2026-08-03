"use client";

import { ChangeEvent, useEffect, useState } from "react";
import {
  importParsedUsers,
  parseUserImportFile,
  type ImportUsersResult,
  type ParseImportResult,
} from "@/services/users/importUsers";
import {
  getUserFormOptions,
  type UserFormOptions,
} from "@/services/users/users";
import { downloadUserImportTemplate } from "@/utils/excel/teacherTemplate";

type Props = {
  open: boolean;
  onClose: () => void;
  onImported?: () => void;
};

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default function ImportUsersModal({
  open,
  onClose,
  onImported,
}: Props) {
  const [options, setOptions] = useState<UserFormOptions | null>(null);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fileInputKey, setFileInputKey] = useState(0);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [parseResult, setParseResult] = useState<ParseImportResult | null>(
    null
  );
  const [importResult, setImportResult] = useState<ImportUsersResult | null>(
    null
  );

  useEffect(() => {
    if (!open) return;

    let mounted = true;

    async function loadOptions() {
      setLoadingOptions(true);

      try {
        const result = await getUserFormOptions();

        if (mounted) {
          setOptions(result);
        }
      } catch (error) {
        if (mounted) {
          setErrorMessage(
            getErrorMessage(error, "Gagal memuat referensi import.")
          );
        }
      } finally {
        if (mounted) {
          setLoadingOptions(false);
        }
      }
    }

    loadOptions();

    return () => {
      mounted = false;
    };
  }, [open]);

  function resetState() {
    setFileName("");
    setParsing(false);
    setImporting(false);
    setErrorMessage("");
    setParseResult(null);
    setImportResult(null);
    setFileInputKey((current) => current + 1);
  }

  function handleClose() {
    resetState();
    onClose();
  }

  async function handleDownloadTemplate() {
    setErrorMessage("");

    try {
      await downloadUserImportTemplate();
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Gagal membuat template import.")
      );
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    setErrorMessage("");
    setParseResult(null);
    setImportResult(null);
    setFileName(file?.name ?? "");

    if (!file) return;

    if (!options) {
      setErrorMessage("Referensi form belum siap. Tunggu sebentar lalu ulangi.");
      return;
    }

    setParsing(true);

    try {
      const result = await parseUserImportFile(file, options);
      setParseResult(result);
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Gagal membaca file Excel.")
      );
    } finally {
      setParsing(false);
    }
  }

  async function handleImport() {
    if (!parseResult?.rows.length) return;

    setImporting(true);
    setErrorMessage("");

    try {
      const result = await importParsedUsers(parseResult.rows);
      setImportResult(result);

      if (result.success > 0) {
        onImported?.();
      }
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Gagal menjalankan import pengguna.")
      );
    } finally {
      setImporting(false);
    }
  }

  if (!open) return null;

  const validCount = parseResult?.rows.length ?? 0;
  const errorCount = parseResult?.errors.length ?? 0;
  const canImport = validCount > 0 && errorCount === 0 && !importing;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-slate-900 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 px-6 py-5">
          <div>
            <h2 className="text-xl font-bold text-white">
              Import Pengguna Excel
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Tambah banyak pengguna dari file template MINDASIH.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >
            Tutup
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {errorMessage && (
            <div className="mb-5 rounded-xl border border-red-900 bg-red-950/40 p-4 text-sm text-red-200">
              {errorMessage}
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="rounded-xl border border-blue-600 px-5 py-3 text-sm font-semibold text-blue-300 transition hover:bg-blue-600 hover:text-white"
            >
              Download Template
            </button>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-300">
                File Excel
              </span>
              <input
                key={fileInputKey}
                type="file"
                accept=".xlsx,.xls"
                disabled={loadingOptions || parsing || importing}
                onChange={handleFileChange}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white file:mr-4 file:rounded-lg file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white disabled:cursor-not-allowed disabled:opacity-50"
              />
            </label>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-4">
            <SummaryCard label="File" value={fileName || "-"} />
            <SummaryCard
              label="Status"
              value={
                loadingOptions
                  ? "Memuat referensi"
                  : parsing
                    ? "Membaca file"
                    : importing
                      ? "Mengimport"
                      : "Siap"
              }
            />
            <SummaryCard label="Valid" value={String(validCount)} />
            <SummaryCard label="Error" value={String(errorCount)} />
          </div>

          {parseResult && errorCount > 0 && (
            <ResultTable
              title="Error Validasi"
              rows={parseResult.errors.map((error) => ({
                key: `${error.rowNumber}-${error.username}`,
                rowNumber: error.rowNumber,
                username: error.username,
                status: "Error",
                message: error.message,
              }))}
            />
          )}

          {parseResult && validCount > 0 && errorCount === 0 && (
            <div className="mt-5 rounded-xl border border-emerald-900 bg-emerald-950/30 p-4 text-sm text-emerald-100">
              {validCount} pengguna siap diimport.
            </div>
          )}

          {importResult && (
            <ResultTable
              title={`Hasil Import: ${importResult.success} berhasil, ${importResult.failed} gagal`}
              rows={importResult.results.map((result) => ({
                key: `${result.rowNumber}-${result.username}`,
                rowNumber: result.rowNumber,
                username: result.username,
                status:
                  result.status === "success" ? "Berhasil" : "Error",
                message: result.initial_password
                  ? `${result.message} Password awal: ${result.initial_password}`
                  : result.message,
              }))}
            />
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-800 px-6 py-5">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl border border-slate-700 px-5 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >
            Batal
          </button>

          <button
            type="button"
            onClick={handleImport}
            disabled={!canImport}
            className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {importing ? "Mengimport..." : "Import Pengguna"}
          </button>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
      <p className="text-xs font-medium uppercase text-slate-500">{label}</p>
      <p className="mt-2 truncate text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

type ResultRow = {
  key: string;
  rowNumber: number;
  username: string;
  status: string;
  message: string;
};

function ResultTable({
  title,
  rows,
}: {
  title: string;
  rows: ResultRow[];
}) {
  return (
    <div className="mt-5 overflow-hidden rounded-xl border border-slate-800">
      <div className="border-b border-slate-800 bg-slate-950 px-4 py-3 text-sm font-semibold text-white">
        {title}
      </div>

      <div className="max-h-72 overflow-y-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-slate-950 text-left text-slate-400">
            <tr>
              <th className="px-4 py-3">Baris</th>
              <th className="px-4 py-3">Username</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Keterangan</th>
            </tr>
          </thead>

          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-t border-slate-800">
                <td className="px-4 py-3 text-slate-300">{row.rowNumber}</td>
                <td className="px-4 py-3 text-white">{row.username}</td>
                <td className="px-4 py-3 text-slate-300">{row.status}</td>
                <td className="px-4 py-3 text-slate-300">{row.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
