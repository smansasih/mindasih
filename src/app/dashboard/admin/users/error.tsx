"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="rounded-xl border border-red-200 bg-red-50 p-8 text-center">

        <h2 className="text-xl font-bold text-red-700">
          Terjadi Kesalahan
        </h2>

        <p className="mt-2 text-red-500">
          {error.message}
        </p>

        <button
          onClick={() => reset()}
          className="mt-6 rounded-lg bg-red-600 px-5 py-2 text-white"
        >
          Coba Lagi
        </button>

      </div>
    </div>
  );
}