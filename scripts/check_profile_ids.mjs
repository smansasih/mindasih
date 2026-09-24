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

async function checkAllProfiles() {
  const { data: allProfiles } = await supabase
    .from("profiles")
    .select("id, user_id, full_name, school_id, profile_roles(roles(code, name))");
  
  console.log("Total profiles:", allProfiles?.length);
  for (const p of allProfiles || []) {
    console.log(`ID: ${p.id} | UserID: ${p.user_id} | SchoolID: ${p.school_id} | Name: ${p.full_name} | Role: ${p.profile_roles?.[0]?.roles?.code}`);
  }
}

checkAllProfiles();
