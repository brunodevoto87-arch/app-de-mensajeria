import {Router} from "express";
import {
    listConversations,
    createConversation,
    getMessages,
    sendMessage, 
    markAsRead,
} from "../controllers/conversation.controller.js";
import {requireAuth} from "../middlewares/requireAuth.js";

const router = Router();

router.use(requireAuth);

router.get("/", listConversations);
router.post("/", createConversation);
router.get("/:id/messages", getMessages);
router.post("/:id/messages", sendMessage);
router.post("/:id/read", markAsRead);

export default router;