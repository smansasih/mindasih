import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

function loadEnvFile(fileName) {
  try {
    const content = readFileSync(fileName, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const match = line.match(/^\s*([^#][^=]+)=(.*)$/);
      if (!match) continue;
      const name = match[1].trim();
      const value = match[2].trim().replace(/^['"]|['"]$/g, "");
      process.env[name] = value;
    }
  } catch (err) {}
}

loadEnvFile(".env.local");

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function testProgressInsert() {
  const instId = "843e3848-f50d-478c-b0af-ffaa88e0c5a0";
  const { data: allProfiles } = await supabase
    .from("profiles")
    .select("id, user_id, full_name");

  console.log("Checking insert for profiles...");
  for (const prof of allProfiles) {
    const userIdToUse = prof.user_id || prof.id;
    const { data: insData, error: insErr } = await supabase
      .from("user_instrument_progress")
      .upsert({
        user_id: userIdToUse,
        instrument_id: instId,
        current_stage: 1,
        is_completed: true,
        completed_at: new Date().toISOString()
      }, { onConflict: "user_id, instrument_id" })
      .select();

    if (insErr) {
      console.log(`❌ Error for ${prof.full_name} (${userIdToUse}):`, insErr.message);
    } else {
      console.log(`✅ Success for ${prof.full_name} -> Progress ID: ${insData?.[0]?.id}`);
    }
  }
}

testProgressInsert();
