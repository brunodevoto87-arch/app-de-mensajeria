import authRoutes from "./routes/auth.routes.js"
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import {env} from "./config/env.js";
import usersRoutes from "./routes/users.routes.js";
import conversationsRoutes from "./routes/conversation.routes.js"

const app = express();

app.use(
    cors({
        origin: env.clientUrl,
        credentials: true,
    })
);
app.use(express.json());
app.use(cookieParser());

app.get("/health", (_req, res)=>{
    res.json({ok: true});
});

app.use("/api/auth", authRoutes);

app.use("/api/users", usersRoutes);

app.use("/api/conversations", conversationsRoutes);

app.use((err, _req, res, _next)=>{
    console.error(err);
    const status = err.statusCode || 500;
    res.status(status).json({
        error: status === 500 ? "Error interno del servidor" : err.message,
    });
});

export default app;