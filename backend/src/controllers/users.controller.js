import { prisma } from "../lib/prisma.js";

export async function listUsers(req, res, next) {
    try {
        const q = String(req.query.q || "").trim().toLowerCase();

        const users = await prisma.user.findMany({
            where: {
                id: { not: req.userId },
                ...(q
                    ? {
                        OR: [
                            { username: { contains: q, mode: "insensitive" } },
                            { displayName: { contains: q, mode: "insensitive" } },
                        ],
                    }
                    : {}),
            },
            select: {
                id: true,
                username: true,
                displayName: true,
                avatarUrl: true,
                bio: true,
            },
            orderBy: { displayName: "asc" },
        });
        return res.json({ users });
    }
    catch (err) {
        return next(err);
    }
}

export async function updateMe(req, res, next) {
    try {
        const { displayName, avatarUrl, bio } = req.body;

        const data = {};
        if (displayName !== undefined) {
            const trimmed = String(displayName).trim();
            if (!trimmed) {
                return res
                    .status(400)
                    .json({ error: "displayName no puede estar vacio" });
            }
            data.displayName = trimmed;
        }
        if (avatarUrl !== undefined) {
            data.avatarUrl = avatarUrl ? String(avatarUrl).trim() : null;
        }
        if (bio !== undefined) {
            data.bio = bio ? String(bio).trim() : null;
        }

        const user = await prisma.user.update({
            where: { id: req.userId },
            data,
            select: {
                id: true,
                email: true,
                username: true,
                displayName: true,
                avatarUrl: true,
                bio: true,
            },
        });
        return res.json({ user });
    }
    catch (err) {
        return next(err);
    }
}