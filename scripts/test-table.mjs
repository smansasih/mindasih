import { createClient } from "@supabase/supabase-js";
import fs from "fs";

const envText = fs.readFileSync(".env.local", "utf8");
const env = {};
envText.split("\n").forEach((line) => {
  const [k, ...v] = line.split("=");
  if (k && v.length) {
    env[k.trim()] = v.join("=").trim().replace(/^["']|["']$/g, "");
  }
});

const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = env.SUPABASE_SERVICE_ROLE_KEY;

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

async function run() {
  // Test if we can upload to public_assets or if we have storage bucket
  const { data: buckets } = await supabaseAdmin.storage.listBuckets();
  console.log('Buckets:', buckets?.map(b => b.name));

  // Let's test saving a json file in public_assets for aspiration data
  const testPayload = { test: true, time: new Date().toISOString() };
  const { error: uploadError } = await supabaseAdmin.storage
    .from('public_assets')
    .upload('aspiration_mapping/test.json', Buffer.from(JSON.stringify(testPayload)), { upsert: true, contentType: 'application/json' });
  console.log('Storage upload test:', uploadError ? uploadError.message : 'OK');
}

run();
