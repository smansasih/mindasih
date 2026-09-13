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

async function check() {
  const { data: pData } = await supabase.from("user_instrument_progress").select("*").limit(1);
  console.log("user_instrument_progress:", Object.keys(pData?.[0] || {}));
  const { data: sData } = await supabase.from("instrument_stages").select("*").limit(1);
  console.log("instrument_stages:", Object.keys(sData?.[0] || {}));
  const { data: iData } = await supabase.from("instruments").select("*").limit(1);
  console.log("instruments:", Object.keys(iData?.[0] || {}));
}

check();
