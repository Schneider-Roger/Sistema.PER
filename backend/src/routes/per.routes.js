import { Router } from "express";
import { exportPer } from "../controllers/per.controller.js";

export const perRoutes = Router();

perRoutes.get("/export", exportPer);
