import cors from "cors";
import express from "express";
import http from "http";
import rateLimit from "express-rate-limit";
import { connectDatabase } from "./config/db";
import { env } from "./config/env";
import authRoutes from "./routes/authRoutes";
import chatRoutes from "./routes/chatRoutes";
import { errorHandler } from "./middleware/error";
import { createSocketServer } from "./socket";

async function bootstrap() {
  await connectDatabase();

  const app = express();
  const server = http.createServer(app);

  app.use(
    cors({
      origin: env.CLIENT_URL
    })
  );
  app.use(express.json({ limit: "5mb" }));
  app.use("/uploads", express.static("uploads"));
  app.use(
    rateLimit({
      windowMs: 60_000,
      max: 200
    })
  );

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/chats", chatRoutes);
  app.use(errorHandler);

  createSocketServer(server);

  server.listen(env.PORT, () => {
    console.log(`Server listening on http://localhost:${env.PORT}`);
  });
}

void bootstrap();
