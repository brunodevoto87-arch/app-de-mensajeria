import "dotenv/config";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import {env} from "../config/env.js";
import {prisma} from "../lib/prisma.js";

const COOKIE_NAME = "token";

function getCookieOptions(){
    const isProd = env.nodeEnv === "production";
    return{
        httpOnly: true,
        sameSite: isProd ? "none" : "lax",
        secure: isProd,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: '/',
    };
}

export async function register(req, res, next){
    try{
        const {email, username, password, displayName} = req.body;
        if (!email || !username || !password){
            return res
                .status(400)
                .json({error: "email, username y password son obligatorios"});
        }

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedUsername = username.trim().toLowerCase();

        const existing = await prisma.user.findFirst({
            where: {
                OR: [{email: normalizedEmail}, {username: normalizedUsername}],
            },
            select: {id: true},
        });
        if(existing){
            return res
                .status(409)
                .json({error: "El email o nombre de usuario ya esta en uso"});
        }
        const passwordHash = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: {
                email: normalizedEmail,
                username: normalizedUsername,
                passwordHash,
                displayName: displayName?.trim() || normalizedUsername,
            },
            select: {
                id: true,
                email: true,
                username: true,
                displayName: true,
                avatarUrl: true,
                bio: true,
            },
        });

        const token = jwt.sign({sub: user.id}, env.jwtSecret, {expiresIn: "7d"});
        res.cookie(COOKIE_NAME, token, getCookieOptions());

        return res.status(201).json({user});
    }
    catch(err){
        return next(err);
    }
}

export async function login(req, res, next){
    try{
        const {email, password} = req.body;

        if(!email || !password){
            return res.status(400).json({error: "email y password son obligatorios"});
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await prisma.user.findUnique({
            where: {email: normalizedEmail},
        });
        if(!user){
            return res.status(401).json({error: "credenciales invalidas"});
        }

        const validPassword = await bcrypt.compare(password, user.passwordHash);
        if(!validPassword){
            return res.status(401).json({error: "Credenciales invalidos"});
        }

        const token = jwt.sign({sub: user.id}, env.jwtSecret, {expiresIn: "7d"});
        res.cookie(COOKIE_NAME, token, getCookieOptions());

        return res.json({
            user: {
                id: user.id,
                email: user.email,
                username: user.username,
                displayName: user.displayName,
                avatarUrl: user.avatarUrl,
                bio: user.bio,
            },
        });
    }
    catch(err){
        return next(err);
    }
}

export function logout(_req, res){
    const isProd = env.nodeEnv === "production";
    res.clearCookie(COOKIE_NAME, {
        httpOnly: true,
        sameSite: isProd ? "none" : "lax",
        secure: isProd,
        path: "/",
    });
    return res.json({ok: true});
}

export async function me(req, res, next){
    try{
        const user = await prisma.user.findUnique({
            where: {id: req.userId},
            select: {
                id: true,
                email: true,
                username: true,
                displayName: true,
                avatarUrl: true,
                bio: true,
            },
        });

        if(!user){
            return res.status(404).json({error: "Usuario no encontrado"});
        }
        return res.json({user});
    }
    catch(err){
        return next(err);
    }
}