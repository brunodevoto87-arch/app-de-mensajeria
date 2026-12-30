import {Router} from "express";
import {listUsers, updateMe} from "../controllers/users.controller.js";
import {requireAuth} from "../middlewares/requireAuth.js";

const router = Router();

router.use(requireAuth);
router.get("/", listUsers);
router.patch("/me", updateMe);

export default router;