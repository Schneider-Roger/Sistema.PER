import fs from "fs";
import path from "path";
import iconv from "iconv-lite";
import { fileURLToPath } from "url";
import { pool } from "../config/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// =========================================================
// Utilitários de padding
// =========================================================
const padRight = (value, length) => {
  const text = String(value ?? "");
  return text.length >= length ? text.slice(0, length) : text.padEnd(length, " ");
};

const padLeft = (value, length, char = "0") => {
  const text = String(value ?? "");
  return text.length >= length ? text.slice(0, length) : text.padStart(length, char);
};

// =========================================================
// Layout base (AJUSTAR conforme arquivo modelo)
// Linha 6 do modelo: 659 caracteres
// =========================================================
const line6Layout = {
  prefix: 32,        // "6" + sequencial(10) + cod1(10) + cod2(11)
  filler1: 63,
  codigo1: 20,
  codigo2: 20,
  nome: 120,
  logradouro: 60,
  tipo: 14,
  complemento: 41,
  numero: 8,
  bairro: 60,
  filler2: 2,
  cep: 8,
  cidade: 70,
  uf: 2,
  filler3: 40,
  flags: 11,
  filler4: 80,
  tail: 7,
  end: 1,
};

const normalizeText = (value) => {
  const text = String(value ?? "");
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();
};

// =========================================================
// Consulta de dados
// =========================================================
export async function fetchEnderecos() {
  const [rows] = await pool.query(
    `SELECT id, nome, tipo_logradouro, logradouro, numero, complemento, bairro, cep, cidade, uf
     FROM enderecos
     ORDER BY uf ASC, cidade ASC, nome ASC, id ASC`
  );
  return rows;
}

// =========================================================
// Montagem do arquivo .PER
// =========================================================
function buildLine2ByUF(enderecos) {
  const counts = new Map();
  for (const row of enderecos) {
    const uf = String(row.uf || "").toUpperCase();
    if (!uf) continue;
    counts.set(uf, (counts.get(uf) || 0) + 1);
  }

  const lines = [];
  [...counts.keys()].sort().forEach((uf) => {
    const total = counts.get(uf);
    lines.push(`2${uf}${padLeft(total, 10)}`);
  });

  return lines;
}

function buildLine6(row, index, codes) {
  const seq = padLeft(index, 10);
  const cod1 = padRight(codes.cod1, 10);
  const cod2 = padRight(codes.cod2, 11);
  const prefix = `6${seq}${cod1}${cod2}`;

  const tipo = padRight(normalizeText(row.tipo_logradouro), line6Layout.tipo);
  const complemento = padRight(normalizeText(row.complemento || ""), line6Layout.complemento);

  return (
    padRight(prefix, line6Layout.prefix) +
    padRight("", line6Layout.filler1) +
    padRight("", line6Layout.codigo1) +
    padRight("", line6Layout.codigo2) +
    padRight(normalizeText(row.nome), line6Layout.nome) +
    padRight(normalizeText(row.logradouro), line6Layout.logradouro) +
    tipo +
    complemento +
    padLeft(normalizeText(row.numero), line6Layout.numero, " ") +
    padRight(normalizeText(row.bairro), line6Layout.bairro) +
    padRight("", line6Layout.filler2) +
    padLeft(String(row.cep || "").replace(/\D/g, ""), line6Layout.cep) +
    padRight(normalizeText(row.cidade), line6Layout.cidade) +
    padRight(normalizeText(row.uf), line6Layout.uf) +
    padRight("", line6Layout.filler3) +
    padRight("N00000N00NN", line6Layout.flags) +
    padRight("", line6Layout.filler4) +
    padLeft("1", line6Layout.tail) +
    padRight("", line6Layout.end)
  );
}

function resolveModelPath() {
  const envPath = process.env.PER_MODEL_PATH;
  if (envPath) return envPath;
  return path.resolve(__dirname, "../../assets/modelo.PER");
}

function resolveModelFile(modelPath) {
  if (!fs.existsSync(modelPath)) return null;
  const stats = fs.statSync(modelPath);
  if (stats.isFile()) return modelPath;

  const files = fs.readdirSync(modelPath)
    .filter((file) => file.toLowerCase().endsWith(".per"))
    .map((file) => path.join(modelPath, file));

  return files[0] || null;
}

function tryLoadModel() {
  const modelPath = resolveModelPath();
  const modelFile = resolveModelFile(modelPath);
  if (!modelFile) return null;

  const rawBuffer = fs.readFileSync(modelFile);
  const raw = iconv.decode(rawBuffer, "cp1252");
  const lines = raw.split(/\r?\n/).filter(Boolean);
  return { modelPath: modelFile, lines, raw };
}

function compareWithModel(generatedRaw, modelRaw) {
  if (!modelRaw) return;
  const modelBuffer = iconv.encode(modelRaw, "cp1252");
  const genBuffer = iconv.encode(generatedRaw, "cp1252");

  if (modelBuffer.length !== genBuffer.length) {
    console.warn("⚠️ PER: tamanho diferente do modelo:", {
      model: modelBuffer.length,
      generated: genBuffer.length,
    });
    return;
  }

  for (let i = 0; i < modelBuffer.length; i += 1) {
    if (modelBuffer[i] !== genBuffer[i]) {
      console.warn("⚠️ PER: divergência no byte", i);
      return;
    }
  }

  console.log("✅ PER: arquivo gerado compatível com o modelo (byte a byte)");
}

export async function generatePerBuffer() {
  const enderecos = await fetchEnderecos();
  const model = tryLoadModel();

  const headerLine = model?.lines?.[0] ?? "1".padEnd(125, " ");
  const line3 = model?.lines?.find((l) => l.startsWith("3")) ?? "3".padEnd(100, " ");

  const cod1 = line3.length >= 11 ? line3.slice(1, 11) : padLeft("", 10);
  const cod2 = line3.length >= 27 ? line3.slice(16, 27) : padLeft("", 11);
  const codes = { cod1, cod2 };

  const line2s = buildLine2ByUF(enderecos);
  const line6s = enderecos.map((row, idx) => buildLine6(row, idx + 1, codes));

  const allLines = [headerLine, ...line2s, line3, ...line6s];
  const content = allLines.join("\r\n") + "\r\n";

  if (model?.raw) {
    compareWithModel(content, model.raw);
  }

  // Encoding CP1252
  return iconv.encode(content, "cp1252");
}
