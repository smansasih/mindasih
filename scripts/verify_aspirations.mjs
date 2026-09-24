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

async function verify() {
  const schoolId = "fa36b070-0991-47bc-83a3-f383a6d8df3e";
  const { data: fileData, error } = await supabase.storage
    .from("public_assets")
    .download(`aspiration_mapping/lk05_${schoolId}.json`);

  if (fileData) {
    const json = JSON.parse(await fileData.text());
    console.log("LK05 Metadata:", json.metadata);
    console.log("LK05 Bagian 1 Rows:", json.bagian1.length);
    console.log("LK05 Bagian 2 Rows:", json.bagian2.length);
    console.log("LK05 Bagian 3 Rows:", json.bagian3.length);
    console.log("LK05 Bagian 4:", json.bagian4);
  } else {
    console.error("Error downloading file:", error);
  }

  // Check responses in DB
  const { data: responses, count } = await supabase
    .from("user_responses")
    .select("id", { count: "exact" });
  console.log("Total user_responses in DB:", count);
}

verify();
