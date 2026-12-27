
import { requireAuth } from "@/middlewares/auth.middleware.ts"
import { Router, Request, Response } from "express"
import File from "@/models/File.ts"
import User from "@/models/User.ts"

const router = Router()

router.get("/", async (req: Request, res: Response) => {
    const isAuth = !!req.session?.userId
    const user = isAuth ? await User.findById(req.session.userId) : null
    const files = user ? await File.find({ 
        owner: user._id, 
        status: "active", 
        expiresAt: { 
            $gt: new Date() 
        } 
    }).sort({ createdAt: -1 }).lean() : []

    res.render("index", { files })
})

router.get("/settings", requireAuth, async (req: Request, res: Response) => {
    // const [files, usedStorage] = await Promise.all([
    //     File.find({ owner: req.session?.userId, status: "active", expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 }).lean(),
    //     User.aggregate([{ $group: { _id: null, total: { $sum: "$usedStorage" } } }]).then(r => r[0]?.total ?? 0)
    // ])

    // what the fuck was the code above ...??? same as L12 in this file, it was shit
    const files = await File.find({ owner: req.session?.userId, 
        status: "active", 
        expiresAt: { 
            $gt: new Date() 
        } 
    }).sort({ createdAt: -1 }).lean()

    res.render("settings", { files, err: req.query.err, msg: req.query.msg })
})

export default router