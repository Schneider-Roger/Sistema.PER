import express from "express";
import cors from "cors";
import { enderecosRoutes } from "./routes/enderecos.routes.js";
import { perRoutes } from "./routes/per.routes.js";
import { entregasRoutes } from "./routes/entregas.routes.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";

export function createApp() {
	const app = express();

	app.use(cors());
	app.use(express.json({ limit: "1mb" }));

	app.get("/health", (req, res) => res.json({ ok: true }));
	app.use("/api/enderecos", enderecosRoutes);
	app.use("/api/per", perRoutes);
	app.use("/api/entregas", entregasRoutes);

	app.use(errorMiddleware);
	return app;
}
