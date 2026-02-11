import { pool } from "../config/db.js";

function buildWhere({ uf, cidade, q }) {
  const where = [];
  const params = [];

  if (uf) { where.push("uf = ?"); params.push(uf); }
  if (cidade) { where.push("cidade = ?"); params.push(cidade); }

  if (q) {
    where.push("(nome LIKE ? OR bairro LIKE ? OR logradouro LIKE ? OR cep LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }

  return {
    sql: where.length ? `WHERE ${where.join(" AND ")}` : "",
    params,
  };
}

export async function listEnderecos(req, res, next) {
  try {
    const { uf, cidade, q } = req.query;
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 20)));
    const offset = (page - 1) * limit;

    const { sql: whereSql, params } = buildWhere({ uf, cidade, q });

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM enderecos ${whereSql}`,
      params
    );
    const total = countRows[0]?.total ?? 0;

    const [rows] = await pool.query(
      `
      SELECT id, nome, tipo_logradouro, logradouro, numero, complemento, bairro, cep, cidade, uf, created_at
      FROM enderecos
      ${whereSql}
      ORDER BY id DESC
      LIMIT ? OFFSET ?
      `,
      [...params, limit, offset]
    );

    res.json({
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      data: rows,
    });
  } catch (err) {
    next(err);
  }
}

export async function getEndereco(req, res, next) {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query(
      `SELECT * FROM enderecos WHERE id = ? LIMIT 1`,
      [id]
    );
    if (!rows.length) return res.status(404).json({ message: "Endereço não encontrado" });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

export async function createEndereco(req, res, next) {
  try {
    const {
      nome,
      tipo_logradouro,
      logradouro,
      numero,
      complemento = null,
      bairro,
      cep,
      cidade,
      uf,
    } = req.body;

    // Validação mínima (backend)
    if (!nome || !tipo_logradouro || !logradouro || !numero || !bairro || !cep || !cidade || !uf) {
      return res.status(400).json({ message: "Campos obrigatórios faltando." });
    }

    const [result] = await pool.query(
      `
      INSERT INTO enderecos
      (nome, tipo_logradouro, logradouro, numero, complemento, bairro, cep, cidade, uf)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [nome, tipo_logradouro, logradouro, numero, complemento, bairro, cep, cidade, uf]
    );

    res.status(201).json({ id: result.insertId });
  } catch (err) {
    next(err);
  }
}

export async function updateEndereco(req, res, next) {
  try {
    const id = Number(req.params.id);
    const {
      nome,
      tipo_logradouro,
      logradouro,
      numero,
      complemento = null,
      bairro,
      cep,
      cidade,
      uf,
    } = req.body;

    const [result] = await pool.query(
      `
      UPDATE enderecos
      SET nome = ?, tipo_logradouro = ?, logradouro = ?, numero = ?,
          complemento = ?, bairro = ?, cep = ?, cidade = ?, uf = ?
      WHERE id = ?
      `,
      [nome, tipo_logradouro, logradouro, numero, complemento, bairro, cep, cidade, uf, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Endereço não encontrado" });
    }

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function deleteEndereco(req, res, next) {
  try {
    const id = Number(req.params.id);
    const [result] = await pool.query(`DELETE FROM enderecos WHERE id = ?`, [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Endereço não encontrado" });
    }

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

export async function listEnderecosPorUF(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT uf, COUNT(*) AS total FROM enderecos GROUP BY uf ORDER BY uf ASC`
    );

    res.json({
      data: rows,
    });
  } catch (err) {
    next(err);
  }
}

export async function listCidadesPorUF(req, res, next) {
  try {
    const uf = String(req.params.uf || '').toUpperCase();
    if (!uf) return res.status(400).json({ message: "UF obrigatória" });

    const [rows] = await pool.query(
      `SELECT cidade, COUNT(*) AS total FROM enderecos WHERE uf = ? GROUP BY cidade ORDER BY total DESC`,
      [uf]
    );

    res.json({
      uf,
      data: rows,
    });
  } catch (err) {
    next(err);
  }
}
