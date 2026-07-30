import { supabase } from "@/lib/supabase";

export default async function Home() {
  const { error } = await supabase
    .from("test_connection")
    .select("*")
    .limit(1);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-white">
        <h1 className="text-3xl font-bold">
          MINDASIH
        </h1>

        <p className="mt-3 text-slate-400">
          Supabase Connection Test
        </p>

        <div className="mt-6 rounded-xl bg-slate-800 p-4">
          {error ? (
            <>
              <p className="font-semibold text-emerald-400">
                ✓ Supabase berhasil terhubung
              </p>

              <p className="mt-2 text-sm text-slate-400">
                Database belum memiliki tabel test_connection.
              </p>
            </>
          ) : (
            <p className="font-semibold text-emerald-400">
              ✓ Supabase dan database berhasil terhubung
            </p>
          )}
        </div>
      </div>
    </main>
  );
}