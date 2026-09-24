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

async function verifyLK06() {
  const schoolId = "fa36b070-0991-47bc-83a3-f383a6d8df3e";
  const { data: fileData, error } = await supabase.storage
    .from("public_assets")
    .download(`vision_mission/lk06_${schoolId}.json`);

  if (fileData) {
    const json = JSON.parse(await fileData.text());
    console.log("LK06 Metadata:", json.metadata);
    console.log("LK06 Bagian 1 Komponen:", json.bagian1.map(b => b.komponen));
    console.log("LK06 Bagian 2 Komponen:", json.bagian2.map(b => b.komponen));
    console.log("LK06 Bagian 3 Komponen:", json.bagian3.map(b => b.komponen));
    console.log("LK06 Bagian 4 Pertanyaan 1 length:", json.bagian4?.pertanyaan1?.length);
    console.log("LK06 Bagian 4 Pertanyaan 2 length:", json.bagian4?.pertanyaan2?.length);
    console.log("LK06 Bagian 4 Pertanyaan 3 length:", json.bagian4?.pertanyaan3?.length);
  } else {
    console.error("Error:", error);
  }
}

verifyLK06();
