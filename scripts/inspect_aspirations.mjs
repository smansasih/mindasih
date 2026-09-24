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

async function inspect() {
  const { data: schools } = await supabase.from("schools").select("*");
  console.log("Schools:", schools);

  const { data: profiles, error: pErr } = await supabase.from("profiles").select("id, user_id, full_name, role, school_id");
  console.log("Profiles count:", profiles?.length, "Error:", pErr);
  console.log("Profiles sample:", profiles?.slice(0, 10));

  // Check roles table and profile_roles table if any
  const { data: profileRoles } = await supabase.from("profile_roles").select("profile_id, role_id, roles(code, name)");
  console.log("Profile roles count:", profileRoles?.length);
  if (profileRoles?.length) {
    console.log("Sample profile roles:", profileRoles.slice(0, 5));
  }

  // Check storage file content
  const { data: fileData } = await supabase.storage.from("public_assets").download("aspiration_mapping/lk05_fa36b070-0991-47bc-83a3-f383a6d8df3e.json");
  if (fileData) {
    const text = await fileData.text();
    console.log("Existing LK05 json content:", text);
  }
}

inspect();
