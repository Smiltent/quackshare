
import { requireAuth } from "@/middlewares/auth.middleware.ts"
import { Router, Request, Response } from "express"
import { deleteFile } from "@/utils/delFile.ts"
import Invite from "@/models/Invite.ts"
import File from "@/models/File.ts"
import User from "@/models/User.ts"
import bcrypt from "bcrypt"

const router = Router()

function back(res: Response, key: "err" | "msg", text: string) {
    return res.redirect(`/settings?${key}=${encodeURIComponent(text)}`)
}

router.post("/password", requireAuth, async (req: Request, res: Response) => {
    const { current, newPass } = req.body
    if (!current || !newPass) return back(res, "err", "both current and new password are required")
 
    const user = await User.findById(req.session.userId)
    if (!user || !(await bcrypt.compare(String(current), user.pass))) return back(res, "err", "current psasword is incorrect")
    
    user.pass = String(newPass)
    await user.save()

    back(res, "msg", "password updated")
})

router.post("/delete", requireAuth, async (req: Request, res: Response) => {
    const user = await User.findById(req.session.userId)
    if (!user || !(await bcrypt.compare(String(req.body.pass ?? ""), user.pass))) {
        return back(res, "err", "password is incorrect")
    }

    if (user.role === "admin" && (await User.countDocuments({ role: "admin" })) <= 1) {
        return back(res, "err", "you are the last admin - promote another user first")
    }

    for (const file of await File.find({ owner: user._id, status: { $ne: "deleted" } })) {
        await deleteFile(file)
    }

    await Invite.deleteMany({ owner: user._id })
    await user.deleteOne()

    req.session.destroy(() => res.redirect("/"))
})

export default router