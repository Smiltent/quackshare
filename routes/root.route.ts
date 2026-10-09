
import { Router, Request, Response } from "express"
import File from "@/models/File.ts"
import User from "@/models/User.ts"

const router = Router()

router.get("/", async (req: Request, res: Response) => {
    const isAuth = !!req.session?.userId
    const user = isAuth ? await User.findById(req.session.userId) : null

    const files = user ? await File.find({ owner: user._id, status: "active", expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).lean() : []

    res.render("index", { authenticated: user, files })
})

export default router