
import { Router, Request, Response } from "express"
import File from "@/models/File.ts"
import User from "@/models/User.ts"
import { requireAuth } from "@/middlewares/auth.middleware.ts";

const router = Router()

router.get("/", async (req: Request, res: Response) => {
    const isAuth = !!req.session?.userId
    const user = isAuth ? await User.findById(req.session.userId) : null
    const files = user ? await File.find({ owner: user._id, status: "active", expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).lean() : []

    res.render("index", { files })
})

router.get("/settings", requireAuth, async (req: Request, res: Response) => {
    const files = await File.find({ owner: req.session?.userId, status: "active", expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).lean()

    res.render("settings", { files })
})

export default router