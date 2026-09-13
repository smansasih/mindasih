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
  } catch (err) {
    console.warn(`Could not read ${fileName}:`, err.message);
  }
}

loadEnvFile(".env.local");

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  }
);

async function main() {
  console.log("Adding COMMITTEE role and positions to database...");

  // 1. Insert role COMMITTEE
  const { data: existingRole, error: roleCheckErr } = await supabase
    .from("roles")
    .select("id, code")
    .eq("code", "COMMITTEE")
    .maybeSingle();

  if (roleCheckErr) {
    console.error("Error checking role:", roleCheckErr);
  }

  if (!existingRole) {
    const { data: newRole, error: roleInsertErr } = await supabase
      .from("roles")
      .insert({
        code: "COMMITTEE",
        name: "Komite / Masyarakat",
        description: "Komite sekolah, tokoh masyarakat, atau perwakilan orang tua/wali.",
      })
      .select()
      .single();

    if (roleInsertErr) {
      console.error("Failed to insert COMMITTEE role:", roleInsertErr);
    } else {
      console.log("Successfully created COMMITTEE role:", newRole);
    }
  } else {
    console.log("Role COMMITTEE already exists:", existingRole);
  }

  // 2. Insert positions
  const positions = [
    { name: "Pengurus Komite Sekolah", category: "COMMUNITY", is_active: true },
    { name: "Anggota Komite Sekolah", category: "COMMUNITY", is_active: true },
    { name: "Tokoh Masyarakat / Mitra", category: "COMMUNITY", is_active: true },
    { name: "Perwakilan Orang Tua / Wali", category: "COMMUNITY", is_active: true },
  ];

  for (const pos of positions) {
    const { data: existingPos } = await supabase
      .from("positions")
      .select("id")
      .eq("name", pos.name)
      .maybeSingle();

    if (!existingPos) {
      const { error: posErr } = await supabase.from("positions").insert(pos);
      if (posErr) {
        console.warn(`Failed to insert position ${pos.name}:`, posErr.message);
      } else {
        console.log(`Inserted position: ${pos.name}`);
      }
    } else {
      console.log(`Position ${pos.name} already exists.`);
    }
  }

  console.log("Done!");
}

main().catch(console.error);
