
import { requireAdmin } from "@/middlewares/auth.middleware.ts"
import { updateSettings } from "@/utils/settings.ts"
import { Router, Request, Response } from "express"
import Invite from "@/models/Invite.ts"
import File from "@/models/File.ts"
import User from "@/models/User.ts"
import { s3 } from "@/index.ts";

const router = Router()

router.get("/", requireAdmin, async (req: Request, res: Response) => {
    const [users, files, invites] = await Promise.all([
        User.find().sort({ createdAt: -1 }).lean(),
        File.find().populate("owner", "user").sort({ createdAt: -1 }).limit(200).lean(),
        Invite.find().sort({ _id: -1 }).lean()
    ])

    res.render("admin/index", { users, files, invites })
})




router.post("/settings", async (req: Request, res: Response) => {
    const b = req.body
    const numb = (v: unknown, fallback: number) => Math.max(0, parseInt(String(v)) || fallback)

    await updateSettings({
        allowUnauthorizedUserUpload: b.allowUnauthorizedUserUpload === "on",
        allowRegistering: b.allowRegistering === "on",
        registeringInviteOnly: b.registeringInviteOnly === "on",

        unauthenticatedMaxUploadLimit: numb(b.unauthMaxMB, 25) * 2**20,
        unauthenticatedMaxDays: numb(b.authMaxMB, 1024) * 2**20,
        authenticatedMaxUploadLimit: numb(b.unauthMaxDays, 7),
        authenticatedMaxDays: numb(b.authMaxDays, 30)
    })

    res.redirect("/admin")
})

router.post("/invites", async (req: Request, res: Response) => {
    const uses = Math.max(1, parseInt(String(req.body.uses)) || 1)
    await Invite.create({ owner: req.session.userId, uses })

    res.redirect("/admin")
})

router.post("/users/:id/toggle-disable", async (req: Request, res: Response) => {
    const target = await User.findById(req.params.id)

    if (target && target._id.toString() !== req.session.userId) {
        target.disabled = !target.disabled
        await target.save()
    }

    res.redirect("/admin")
})

router.post("/users/:id/delete", async (req: Request, res: Response) => {
    const file = await File.findById(req.params.id)
    
    if (file && file.status !== "deleted") {
        await s3.delete(file.s3!.key).catch(() => {}) // im lazy

        file.status = "deleted"
        await file.save()

        if (file.owner) {
            await User.findByIdAndUpdate(file.owner, { $inc: { usedStorage: -file.sizeInBytes } })
        }
    }

    res.redirect("/admin")
})

export default router