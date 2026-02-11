import { Router } from "express";
import {
  listEnderecos,
  getEndereco,
  createEndereco,
  updateEndereco,
  deleteEndereco,
  listEnderecosPorUF,
  listCidadesPorUF,
} from "../controllers/enderecos.controller.js";

export const enderecosRoutes = Router();

enderecosRoutes.get("/", listEnderecos);
enderecosRoutes.get("/stats/uf", listEnderecosPorUF);
enderecosRoutes.get("/stats/uf/:uf/cidades", listCidadesPorUF);
enderecosRoutes.get("/:id", getEndereco);
enderecosRoutes.post("/", createEndereco);
enderecosRoutes.put("/:id", updateEndereco);
enderecosRoutes.delete("/:id", deleteEndereco);
