import { Router } from "express";
import multer from "multer";
import { uploadNaoEntrega, getEdicaoSummary, listEdicoes, listNaoEntreguesByEdicao } from "../controllers/entregas.controller.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const router = Router();

router.post("/nao-entrega/upload", upload.single("file"), uploadNaoEntrega);
router.get("/edicoes/:edicao", getEdicaoSummary);
router.get("/edicoes", listEdicoes);
router.get("/edicoes/:edicao/nao-entregues", listNaoEntreguesByEdicao);

export const entregasRoutes = router;
