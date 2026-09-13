import { readFileSync, writeFileSync } from "node:fs";
import pdf from "pdf-parse/lib/pdf-parse.js";

async function parsePdf(filePath) {
  const dataBuffer = readFileSync(filePath);
  try {
    const data = await pdf(dataBuffer);
    return data.text;
  } catch (e) {
    return "Error parsing: " + e.message;
  }
}

async function main() {
  const pdf1 = "D:/PROJECT/MINDASIH/Guru Smansasih_pola pikir.pdf";
  const pdf2 = "D:/PROJECT/MINDASIH/Hasil Pemetaan nama user.pdf";
  const pdf3 = "D:/PROJECT/MINDASIH/Analisa Pemetaan Pola Pikir warga sekolah.pdf";

  console.log("=== PARSING Guru Smansasih_pola pikir.pdf ===");
  const text1 = await parsePdf(pdf1);
  writeFileSync("D:/PROJECT/MINDASIH/mindasih/scripts/parsed_guru_smansasih.txt", text1);
  console.log("PDF 1 length:", text1.length, "\nSnippet:\n", text1.slice(0, 500));

  console.log("\n=== PARSING Hasil Pemetaan nama user.pdf ===");
  const text2 = await parsePdf(pdf2);
  writeFileSync("D:/PROJECT/MINDASIH/mindasih/scripts/parsed_hasil_pemetaan.txt", text2);
  console.log("PDF 2 length:", text2.length, "\nSnippet:\n", text2.slice(0, 500));

  console.log("\n=== PARSING Analisa Pemetaan Pola Pikir warga sekolah.pdf ===");
  const text3 = await parsePdf(pdf3);
  writeFileSync("D:/PROJECT/MINDASIH/mindasih/scripts/parsed_analisa_pemetaan.txt", text3);
  console.log("PDF 3 length:", text3.length, "\nSnippet:\n", text3.slice(0, 500));
}

main().catch(console.error);
