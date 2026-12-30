import {prisma} from "../lib/prisma.js";

const memberUserSelect = {
    id: true,
    username: true,
    displayName: true,
    avatarUrl: true,
    lastSeenAt: true,
};

export async function listConversations(req, res, next){
    try{
        const conversations = await prisma.conversation.findMany({
            where:{
                members: {some: {userId: req.userId}},
            },
            include:{
                members:{
                    include: {user:{select: memberUserSelect}},
                },
                messages: {
                    orderBy: {createdAt: "desc"},
                    take: 1,
                    include: {sender: {select: memberUserSelect}},
                },
            },
            orderBy: {updatedAt: "desc"},
        });

        const formatted = conversations.map((c)=>{
            const me = c.members.find((m)=> m.userId === req.userId);
            const lastMessage = c.messages[0] ?? null;
            return{
                id: c.id,
                isGroup: c.isGroup,
                title: c.title,
                updatedAt: c.updatedAt,
                lastReadAt: me?.lastReadAt ?? null,
                members: c.members.map((m) => m.user),
                lastMessage,
            };
        });
        return res.json({conversations: formatted});
    }
    catch(err){
        return next(err);
    }
}

export async function createConversation(req, res, next){
    try{
        const {recipientId, participantIds, isGroup = false, title} = req.body;

        // 1 a 1 (DM): reutiliza si ya existe entre ambos usuarios
        if (!isGroup){
            const otherId = String(recipientId || '').trim();
            if(!otherId){
                return res.status(400).json({error: "recipientId es obligatorio"});
            }
            if(otherId === req.userId){
                return res
                    .status(400)
                    .json({error: "No podes crear un chat directo con vos mismo"});
            }

            const otherUser = await prisma.user.findUnique({
                where: {id: otherId},
                select: {id: true},
            });
            if(!otherUser){
                return res.status(404).json({error: "Usuario destino no encontrado"});
            }

            const existing = await prisma.conversation.findFirst({
                where: {
                    isGroup: false,
                    AND:  [
                        {members: {some: {userId: req.userId}}},
                        {members: {some: {userId: otherId}}},
                    ],
                },
                include:{
                    members: {include:{user: {select: memberUserSelect}}},
                },
            });
            if (existing && existing.members.length === 2){
                return res.status(200).json({
                    conversation: {
                        id: existing.id,
                        isGroup: existing.isGroup,
                        title: existing.title,
                        members: existing.members.map((m)=> m.user),
                    },
                });
            }

            const created = await prisma.conversation.create({
                data: {
                    isGroup: false,
                    members: {
                        create: [{ userId: req.userId}, {userId: otherId}],
                    },
                },
                include:{
                    members: {include: {user: {select: memberUserSelect}}},
                },
            });

            return res.status(201).json({
                conversation:{
                    id: created.id,
                    isGroup: created.isGroup,
                    title: created.title,
                    members: created.members.map((m) => m.user),
                },
            });
        }
        // Grupo
        const rawIds = Array.isArray(participantIds) ? participantIds : [];
        const uniqueIds = [...new Set([req.userId, ...rawIds.map(String)])];
        if(uniqueIds.length < 3){
            return res.status(400).json({
                error: "Un grupo requiere al menos 3 participantes (incluyendote)",
            });
        }
        const cleanTitle = String(title || '').trim();
        if(!cleanTitle){
            return res.status(400).json({error: "El grupo necesita un title"});
        }
        const createdGroup = await prisma.conversation.create({
            data: {
                isGroup: true,
                title: cleanTitle,
                members: {
                    create: uniqueIds.map((userId)=>({userId})),
                },
            },
            include: {
                members: {include: {user: {select: memberUserSelect}}},
            },
        });
        return res.status(201).json({
            conversation:{
                id: createdGroup.id,
                isGroup: createdGroup.isGroup,
                title: createdGroup.title,
                members: createdGroup.members.map((m) => m.user),
            },
        });
    }
    catch(err){
        return next(err);
    }
}

export async function getMessages(req, res, next){
    try{
        const {id} = req.params;

        const membership = await prisma.conversationMember.findUnique({
            where:{
                conversationId_userId: {conversationId: id, userId: req.userId},
            },
        });
        if (!membership){
            return res 
                .status(403)
                .json({error: "No tenes acceso a esta conversacion"});
        }

        const messages = await  prisma.message.findMany({
            where: {conversationId: id},
            include: {sender: {select: memberUserSelect}},
            orderBy: {createdAt: "asc"}, 
        });

        return res.json({messages});
    }
    catch(err){
        return next(err);
    }
}

export async function sendMessage(req, res, next){
    try{
        const {id} = req.params;
        const content = String(req.body.content || '').trim();
        const imageUrl = req.body.imageUrl ? String(req.body.imageUrl).trim() : null;

        if (!content && !imageUrl){
            return res
                .status(400)
                .json({error: "El mensaje debe tener content o imageUrl"});
        }

        const membership = await prisma.conversationMember.findUnique({
            where: {
                conversationId_userId: { conversationId: id, userId: req.userId },
            },
        });
        if(!membership){
            return res
                .status(403)
                .json({error: "No tenes acceso a esta conversacion"});
        }

        const [message] = await prisma.$transaction([
            prisma.message.create({
                data: {
                    conversationId: id,
                    senderId: req.userId,
                    content,
                    imageUrl,
                },
                include: {sender: {select: memberUserSelect}},
            }),
            prisma.conversation.update({
                where: {id},
                data: {updatedAt: new Date()},
            }),
        ]);
        return res.status(201).json({message});
    }
    catch(err){
        return next(err);
    }
}

export async function markAsRead(req, res, next){
    try{
        const {id} = req.params;

        const membership = await prisma.conversationMember.findUnique({
            where: {
                conversationId_userId: {conversationId: id, userId: req.userId},
            },
        });
        if(!membership){
            return res
                .status(403)
                .json({error: "No tenes acceso a esta conversacion"});
        }
        const updated = await prisma.conversationMember.update({
            where: {
                conversationId_userId: {conversationId: id, userId: req.userId},
            },
            data: {lastReadAt: new Date()},
            select: {conversationId: true, userId: true, lastReadAt: true},
        });
        return res.json({membership: updated});
    }
    catch(err){
        return next(err);
    }
}