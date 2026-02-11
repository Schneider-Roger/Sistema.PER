import { generatePerBuffer } from "../services/perGenerator.service.js";

export async function exportPer(req, res, next) {
  try {
    const buffer = await generatePerBuffer();
    const date = new Date();
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    const filename = `export_PER_${y}${m}${d}.per`;

    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("Content-Disposition", `attachment; filename=${filename}`);
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}
