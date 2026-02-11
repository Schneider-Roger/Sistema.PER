import XLSX from "xlsx";
import iconv from "iconv-lite";
import { pool } from "../config/db.js";

function normalizeText(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]/g, "");
}

function formatDate(value) {
  if (value == null || value === "") return "";
  if (typeof value === "number") {
    try {
      return XLSX.SSF.format("dd/mm/yyyy", value);
    } catch (err) {
      return String(value);
    }
  }
  return String(value).trim();
}

function findHeaderIndex(rows) {
  return rows.findIndex((row) =>
    row.some((cell) => normalizeText(cell).includes("codigoassinante"))
  );
}

function parseHtmlTableRows(buffer) {
  const html = iconv.decode(buffer, "latin1");
  if (!html.toLowerCase().includes("<table")) {
    return { rows: [], headerMap: {} };
  }

  const rows = [];
  const trRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let trMatch;
  while ((trMatch = trRegex.exec(html))) {
    const trContent = trMatch[1];
    const cellRegex = /<(td|th)[^>]*>([\s\S]*?)<\/(td|th)>/gi;
    const cells = [];
    let cellMatch;
    while ((cellMatch = cellRegex.exec(trContent))) {
      const text = cellMatch[2]
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/\s+/g, " ")
        .trim();
      cells.push(text);
    }
    if (cells.length) rows.push(cells);
  }

  const headerIndex = findHeaderIndex(rows);
  if (headerIndex === -1) {
    return { rows: [], headerMap: {} };
  }

  const headerRow = rows[headerIndex];
  const headerMap = {};

  headerRow.forEach((cell, idx) => {
    const key = normalizeText(cell);
    if (key) headerMap[key] = idx;
  });

  const getCol = (...candidates) => {
    for (const candidate of candidates) {
      if (candidate in headerMap) return headerMap[candidate];
    }
    return -1;
  };

  const idxCodigo = getCol("codigoassinante", "codigoassinante", "codigoassin");
  const idxNome = getCol("nomeassinante", "nomeassinante", "nomeassinat");
  const idxData = getCol("data");
  const idxMotivo = getCol("motivo");
  const idxObservacao = getCol("observacao", "observacao");
  const idxEdicao = getCol("edicao");
  const idxPeriodico = getCol("periodico");

  const dataRows = rows.slice(headerIndex + 1);
  const parsed = [];

  for (const row of dataRows) {
    const codigo = idxCodigo >= 0 ? String(row[idxCodigo] || "").trim() : "";
    const nome = idxNome >= 0 ? String(row[idxNome] || "").trim() : "";

    if (!codigo && !nome) continue;

    parsed.push({
      codigo_assinante: codigo,
      nome,
      data: idxData >= 0 ? formatDate(row[idxData]) : "",
      motivo: idxMotivo >= 0 ? String(row[idxMotivo] || "").trim() : "",
      observacao: idxObservacao >= 0 ? String(row[idxObservacao] || "").trim() : "",
      edicao: idxEdicao >= 0 ? String(row[idxEdicao] || "").trim() : "",
      periodico: idxPeriodico >= 0 ? String(row[idxPeriodico] || "").trim() : "",
    });
  }

  return { rows: parsed, headerMap };
}

function parseNaoEntregaRows(buffer) {
  try {
    const workbook = XLSX.read(buffer, { type: "buffer", cellDates: false });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });

    const headerIndex = findHeaderIndex(rows);
    if (headerIndex === -1) {
      return parseHtmlTableRows(buffer);
    }

    const headerRow = rows[headerIndex];
    const headerMap = {};

    headerRow.forEach((cell, idx) => {
      const key = normalizeText(cell);
      if (key) headerMap[key] = idx;
    });

    const getCol = (...candidates) => {
      for (const candidate of candidates) {
        if (candidate in headerMap) return headerMap[candidate];
      }
      return -1;
    };

    const idxCodigo = getCol("codigoassinante", "codigoassinante", "codigoassin");
    const idxNome = getCol("nomeassinante", "nomeassinante", "nomeassinat");
    const idxData = getCol("data");
    const idxMotivo = getCol("motivo");
    const idxObservacao = getCol("observacao", "observacao");
    const idxEdicao = getCol("edicao");
    const idxPeriodico = getCol("periodico");

    const dataRows = rows.slice(headerIndex + 1);
    const parsed = [];

    for (const row of dataRows) {
      const codigo = idxCodigo >= 0 ? String(row[idxCodigo] || "").trim() : "";
      const nome = idxNome >= 0 ? String(row[idxNome] || "").trim() : "";

      if (!codigo && !nome) continue;

      parsed.push({
        codigo_assinante: codigo,
        nome,
        data: idxData >= 0 ? formatDate(row[idxData]) : "",
        motivo: idxMotivo >= 0 ? String(row[idxMotivo] || "").trim() : "",
        observacao: idxObservacao >= 0 ? String(row[idxObservacao] || "").trim() : "",
        edicao: idxEdicao >= 0 ? String(row[idxEdicao] || "").trim() : "",
        periodico: idxPeriodico >= 0 ? String(row[idxPeriodico] || "").trim() : "",
      });
    }

    return { rows: parsed, headerMap };
  } catch (err) {
    return parseHtmlTableRows(buffer);
  }
}

async function hasCodigoAssinanteColumn() {
  const [rows] = await pool.query(
    "SELECT COUNT(*) AS total FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'enderecos' AND COLUMN_NAME = 'codigo_assinante'"
  );
  return Number(rows?.[0]?.total || 0) > 0;
}

async function ensureEntregasEdicaoTable() {
  await pool.query(
    `
    CREATE TABLE IF NOT EXISTS entregas_edicao (
      id INT AUTO_INCREMENT PRIMARY KEY,
      edicao VARCHAR(20) NOT NULL UNIQUE,
      match_field VARCHAR(30) NOT NULL,
      total_cadastros INT NOT NULL,
      total_arquivo INT NOT NULL,
      total_nao_entregues INT NOT NULL,
      total_nao_encontrados INT NOT NULL,
      total_entregues INT NOT NULL,
      motivos_json TEXT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
    `
  );
}

async function ensureMotivosColumn() {
  const [rows] = await pool.query(
    "SELECT COUNT(*) AS total FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'entregas_edicao' AND COLUMN_NAME = 'motivos_json'"
  );
  if (Number(rows?.[0]?.total || 0) === 0) {
    await pool.query("ALTER TABLE entregas_edicao ADD COLUMN motivos_json TEXT NULL");
  }
}

async function ensureNaoEntreguesTable() {
  await pool.query(
    `
    CREATE TABLE IF NOT EXISTS entregas_nao_entregues (
      id INT AUTO_INCREMENT PRIMARY KEY,
      edicao VARCHAR(20) NOT NULL,
      codigo_assinante VARCHAR(30) NULL,
      nome VARCHAR(255) NULL,
      data DATE NULL,
      motivo VARCHAR(255) NULL,
      observacao VARCHAR(255) NULL,
      periodico VARCHAR(255) NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_edicao (edicao)
    )
    `
  );
}

async function replaceNaoEntregues(edicao, rows) {
  await ensureNaoEntreguesTable();
  await pool.query("DELETE FROM entregas_nao_entregues WHERE edicao = ?", [edicao]);

  if (!rows.length) return;

  const values = rows.map((row) => [
    edicao,
    row.codigo_assinante || null,
    row.nome || null,
    toIsoDate(row.data),
    row.motivo || null,
    row.observacao || null,
    row.periodico || null,
  ]);

  await pool.query(
    `
    INSERT INTO entregas_nao_entregues
      (edicao, codigo_assinante, nome, data, motivo, observacao, periodico)
    VALUES ?
    `,
    [values]
  );
}

function buildMotivos(rows) {
  const map = new Map();
  rows.forEach((row) => {
    const motivo = String(row.motivo || '').trim() || 'Sem motivo';
    map.set(motivo, (map.get(motivo) || 0) + 1);
  });

  return Array.from(map.entries())
    .map(([motivo, total]) => ({ motivo, total }))
    .sort((a, b) => b.total - a.total);
}

function toIsoDate(value) {
  const text = String(value || '').trim();
  if (!text) return null;
  const match = text.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (match) {
    const [, dd, mm, yyyy] = match;
    return `${yyyy}-${mm}-${dd}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  return null;
}

async function saveEdicaoSummary(edicao, summary) {
  await ensureEntregasEdicaoTable();
  await ensureMotivosColumn();

  await pool.query(
    `
    INSERT INTO entregas_edicao
      (edicao, match_field, total_cadastros, total_arquivo, total_nao_entregues, total_nao_encontrados, total_entregues, motivos_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      match_field = VALUES(match_field),
      total_cadastros = VALUES(total_cadastros),
      total_arquivo = VALUES(total_arquivo),
      total_nao_entregues = VALUES(total_nao_entregues),
      total_nao_encontrados = VALUES(total_nao_encontrados),
      total_entregues = VALUES(total_entregues),
      motivos_json = VALUES(motivos_json)
    `,
    [
      edicao,
      summary.matchField,
      summary.totalCadastros,
      summary.totalNaoEntregaArquivo,
      summary.totalNaoEntregaEncontrados,
      summary.totalNaoEntregaNaoEncontrados,
      summary.totalEntregues,
      summary.motivosJson || null,
    ]
  );
}

export async function getEdicaoSummary(req, res, next) {
  try {
    const edicao = String(req.params.edicao || "").trim();
    if (!edicao) return res.status(400).json({ message: "Edição obrigatória" });

    await ensureEntregasEdicaoTable();
    await ensureMotivosColumn();
    const [rows] = await pool.query(
      "SELECT edicao, match_field, total_cadastros, total_arquivo, total_nao_entregues, total_nao_encontrados, total_entregues, motivos_json, updated_at FROM entregas_edicao WHERE edicao = ? LIMIT 1",
      [edicao]
    );

    if (!rows.length) {
      return res.json({
        edicao,
        data: null,
      });
    }

    const row = rows[0];
    let motivos = [];
    if (row.motivos_json) {
      try {
        motivos = JSON.parse(row.motivos_json);
      } catch (err) {
        motivos = [];
      }
    }
    res.json({
      edicao: row.edicao,
      data: {
        matchField: row.match_field,
        totalCadastros: row.total_cadastros,
        totalNaoEntregaArquivo: row.total_arquivo,
        totalNaoEntregaEncontrados: row.total_nao_entregues,
        totalNaoEntregaNaoEncontrados: row.total_nao_encontrados,
        totalEntregues: row.total_entregues,
        motivos,
        updatedAt: row.updated_at,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listNaoEntreguesByEdicao(req, res, next) {
  try {
    const edicao = String(req.params.edicao || "").trim();
    if (!edicao) return res.status(400).json({ message: "Edição obrigatória" });

    await ensureNaoEntreguesTable();
    const [rows] = await pool.query(
      `
      SELECT codigo_assinante, nome, DATE_FORMAT(data, '%d/%m/%Y') AS data, motivo, observacao, periodico
      FROM entregas_nao_entregues
      WHERE edicao = ?
      ORDER BY nome ASC
      `,
      [edicao]
    );

    res.json({
      edicao,
      data: rows,
    });
  } catch (err) {
    next(err);
  }
}

export async function listEdicoes(req, res, next) {
  try {
    await ensureEntregasEdicaoTable();
    const [rows] = await pool.query(
      "SELECT edicao, updated_at FROM entregas_edicao ORDER BY CAST(edicao AS UNSIGNED) DESC, edicao DESC"
    );

    res.json({
      data: rows,
    });
  } catch (err) {
    next(err);
  }
}

export async function uploadNaoEntrega(req, res, next) {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({ message: "Arquivo .xls obrigatório." });
    }

    const { rows } = parseNaoEntregaRows(req.file.buffer);

    if (!rows.length) {
      return res.status(400).json({ message: "Não foi possível ler o relatório." });
    }

    const edicaoFromFile = String(rows.find((row) => row.edicao)?.edicao || "").trim();
    if (!edicaoFromFile) {
      return res.status(400).json({ message: "Edição não encontrada no arquivo." });
    }

    const motivos = buildMotivos(rows);

    await replaceNaoEntregues(edicaoFromFile, rows);

    const totalNaoEntregaArquivo = rows.length;
    const totalCadastrosRows = await pool.query("SELECT COUNT(*) AS total FROM enderecos");
    const totalCadastros = Number(totalCadastrosRows?.[0]?.[0]?.total || 0);

    const useCodigo = await hasCodigoAssinanteColumn();

    if (useCodigo) {
      const codes = Array.from(new Set(rows.map((r) => r.codigo_assinante).filter(Boolean)));
      const [enderecos] = codes.length
        ? await pool.query(
            "SELECT id, codigo_assinante, nome FROM enderecos WHERE codigo_assinante IN (?)",
            [codes]
          )
        : [[]];

      const foundSet = new Set(enderecos.map((e) => String(e.codigo_assinante).trim()));
      const naoEntregues = [];
      const naoEncontrados = [];

      rows.forEach((row) => {
        if (row.codigo_assinante && foundSet.has(row.codigo_assinante)) {
          naoEntregues.push(row);
        } else {
          naoEncontrados.push(row);
        }
      });

      const totalNaoEntregaEncontrados = naoEntregues.length;
      const totalNaoEntregaNaoEncontrados = naoEncontrados.length;
      const totalEntregues = Math.max(0, totalCadastros - totalNaoEntregaEncontrados);

      const summary = {
        matchField: "codigo_assinante",
        totalCadastros,
        totalNaoEntregaArquivo,
        totalNaoEntregaEncontrados,
        totalNaoEntregaNaoEncontrados,
        totalEntregues,
        motivos,
        motivosJson: JSON.stringify(motivos),
        naoEntregues: naoEntregues.slice(0, 200),
        naoEncontrados: naoEncontrados.slice(0, 200),
      };

      await saveEdicaoSummary(edicaoFromFile, summary);

      return res.json({
        edicao: edicaoFromFile,
        ...summary,
      });
    }

    const [enderecos] = await pool.query("SELECT id, nome FROM enderecos");
    const nomeMap = new Map();

    enderecos.forEach((e) => {
      nomeMap.set(normalizeText(e.nome), e.id);
    });

    const naoEntregues = [];
    const naoEncontrados = [];

    rows.forEach((row) => {
      const key = normalizeText(row.nome);
      if (key && nomeMap.has(key)) {
        naoEntregues.push(row);
      } else {
        naoEncontrados.push(row);
      }
    });

    const totalNaoEntregaEncontrados = naoEntregues.length;
    const totalNaoEntregaNaoEncontrados = naoEncontrados.length;
    const totalEntregues = Math.max(0, totalCadastros - totalNaoEntregaEncontrados);

    const summary = {
      matchField: "nome",
      totalCadastros,
      totalNaoEntregaArquivo,
      totalNaoEntregaEncontrados,
      totalNaoEntregaNaoEncontrados,
      totalEntregues,
      motivos,
      motivosJson: JSON.stringify(motivos),
      naoEntregues: naoEntregues.slice(0, 200),
      naoEncontrados: naoEncontrados.slice(0, 200),
    };

    await saveEdicaoSummary(edicaoFromFile, summary);

    return res.json({
      edicao: edicaoFromFile,
      ...summary,
    });
  } catch (err) {
    next(err);
  }
}
