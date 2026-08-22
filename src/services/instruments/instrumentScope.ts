import { supabase } from "@/lib/supabase";

export type InstrumentScopeMap = Record<string, string[]>; // { [instrument_id]: ["ALL"] or ["school_id_1", "school_id_2"] }

export async function getInstrumentSchoolsMapping(): Promise<InstrumentScopeMap> {
  try {
    const { data } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "instrument_schools_mapping")
      .maybeSingle();

    return (data?.value as InstrumentScopeMap) || {};
  } catch (err) {
    console.error("Gagal mengambil pemetaan sekolah instrumen:", err);
    return {};
  }
}

export async function updateInstrumentSchoolScope(instrumentId: string, schoolIds: string[]): Promise<boolean> {
  try {
    const current = await getInstrumentSchoolsMapping();
    const updated = {
      ...current,
      [instrumentId]: schoolIds.length === 0 ? ["ALL"] : schoolIds,
    };

    const { error } = await supabase.from("app_settings").upsert({
      key: "instrument_schools_mapping",
      value: updated,
    });

    if (error) throw error;
    return true;
  } catch (err) {
    console.error("Gagal memperbarui cakupan sekolah instrumen:", err);
    return false;
  }
}

export function isInstrumentAccessibleBySchool(
  instrumentId: string,
  userSchoolId: string | null | undefined,
  mapping: InstrumentScopeMap
): boolean {
  const allowed = mapping[instrumentId];
  // Jika tidak diatur secara eksplisit atau berisi "ALL", berarti instrumen global (dapat diakses semua)
  if (!allowed || allowed.length === 0 || allowed.includes("ALL")) {
    return true;
  }

  if (!userSchoolId) return true; // Super admin atau user tanpa school_id
  return allowed.includes(userSchoolId);
}
