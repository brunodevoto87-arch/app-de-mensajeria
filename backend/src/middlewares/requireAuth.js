import jwt from "jsonwebtoken";
import {env} from "../config/env.js";

export function requireAuth(req, res, next){
    const token = req.cookies?.token;

    if (!token){
        return res.status(401).json({error: "No autenticado"});
    }
    try{
        const payload = jwt.verify(token, env.jwtSecret);
        req.userId = payload.sub;
        return next();
    }
    catch{
        return res.status(401).json({error: "Sesion invalida o expirada"});
    }
}