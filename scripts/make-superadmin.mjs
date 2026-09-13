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

async function main() {
  console.log("Looking up user 'smansasihsmart'...");
  
  // 1. Find profile with username 'smansasihsmart'
  const { data: profile, error: pErr } = await supabase
    .from("profiles")
    .select("id, user_id, username, full_name, email")
    .eq("username", "smansasihsmart")
    .maybeSingle();

  if (pErr) {
    console.error("Error finding profile:", pErr);
    return;
  }

  if (!profile) {
    console.error("Profile with username 'smansasihsmart' not found! Let's search all profiles with similar names...");
    const { data: allProfiles } = await supabase.from("profiles").select("id, username, full_name").limit(20);
    console.log("Existing profiles:", allProfiles);
    return;
  }

  console.log("Found profile:", profile);

  // 2. Find SUPER_ADMIN role ID
  const { data: superAdminRole, error: rErr } = await supabase
    .from("roles")
    .select("id, code, name")
    .eq("code", "SUPER_ADMIN")
    .single();

  if (rErr || !superAdminRole) {
    console.error("SUPER_ADMIN role not found:", rErr);
    return;
  }

  console.log("SUPER_ADMIN role:", superAdminRole);

  // 3. Check existing profile_roles
  const { data: existingProfileRoles } = await supabase
    .from("profile_roles")
    .select("id, profile_id, role_id")
    .eq("profile_id", profile.id);

  console.log("Current profile_roles:", existingProfileRoles);

  // 4. Upsert/Insert SUPER_ADMIN role for profile
  const hasSuperAdmin = existingProfileRoles?.some(pr => pr.role_id === superAdminRole.id);
  if (!hasSuperAdmin) {
    const { data: newPR, error: prErr } = await supabase
      .from("profile_roles")
      .insert({
        profile_id: profile.id,
        role_id: superAdminRole.id
      })
      .select();
    
    if (prErr) {
      console.error("Error inserting profile_role:", prErr);
    } else {
      console.log("Successfully assigned SUPER_ADMIN role:", newPR);
    }
  } else {
    console.log("User 'smansasihsmart' already has SUPER_ADMIN role assigned.");
  }

  // Also verify user can access admin
  console.log("Done upgrading 'smansasihsmart' to superadmin!");
}

main().catch(console.error);
