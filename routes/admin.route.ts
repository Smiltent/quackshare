
import { requireAdmin, requireAuth } from "@/middlewares/auth.middleware.ts"
import { updateSettings } from "@/utils/settings.ts"
import { getUsedStorage } from "@/utils/storage.ts"
import { Router, Request, Response } from "express"
import { deleteFile } from "@/utils/delFile.ts"
import Invite from "@/models/Invite.ts"
import File from "@/models/File.ts"
import User from "@/models/User.ts"

const router = Router()

router.get("/", requireAuth, requireAdmin, async (req: Request, res: Response) => {
    const [users, files, invites, usedStorage] = await Promise.all([
        User.find().sort({ createdAt: -1 }).lean(),
        File.find().populate("owner", "user").sort({ createdAt: -1 }).limit(200).lean(),
        Invite.find().sort({ _id: -1 }).lean(),
        getUsedStorage()
    ])

    res.render("admin/index", { users, files, invites, usedStorage })
})




router.post("/settings", requireAuth, requireAdmin, async (req: Request, res: Response) => {
    const b = req.body
    const numb = (v: unknown, fallback: number) => {
        const n = parseInt(String(v))
        return Number.isFinite(n) ? Math.max(0, n) : fallback
    }

    let oidcGroupLimits = {}
    try {
        oidcGroupLimits = JSON.parse(String(b.oidcGroupLimits || "{}"))
    } catch {}

    await updateSettings({
        allowUnauthorizedUserUpload: b.allowUnauthorizedUserUpload === "on",
        allowRegistering: b.allowRegistering === "on",
        registeringInviteOnly: b.registeringInviteOnly === "on",

        enableWebhookNotifications: b.enableWebhookNotifications === "on",
        webhookNotifyAt: Math.min(100, Math.max(1, numb(b.webhookNotifyAt, 85))),
        webhookUrl: b.webhookUrl,
        storageLimit: numb(b.storageLimitGB, 1000) * 2**30,

        oidcGroupLimits,

        unauthenticatedMaxUploadsPerIPPerDay: numb(b.unauthenticatedMaxUploadsPerIPPerDay, 0),
        unauthenticatedMaxUploadLimit: numb(b.unauthenticatedMaxUploadLimit, 25) * 2**20,
        unauthenticatedMaxDays: numb(b.unauthenticatedMaxDays, 7),

        authenticatedMaxUploadsPerIPPerDay: numb(b.authenticatedMaxUploadsPerIPPerDay, 0),
        authenticatedMaxStorageLimit: numb(b.authenticatedMaxStorageLimit, 25) * 2**20,
        authenticatedMaxUploadLimit: numb(b.authenticatedMaxUploadLimit, 1024) * 2**20,
        authenticatedMaxDays: numb(b.authenticatedMaxDays, 30)
    })

    res.redirect("/admin")
})

router.post("/invites", requireAuth, requireAdmin, async (req: Request, res: Response) => {
    const uses = Math.max(1, parseInt(String(req.body.uses)) || 1)
    await Invite.create({ owner: req.session.userId, uses })

    res.redirect("/admin")
})

router.post("/users/:id/toggle-disable", requireAuth, requireAdmin, async (req: Request, res: Response) => {
    const target = await User.findById(req.params.id)

    if (target && target._id.toString() !== req.session.userId) {
        target.disabled = !target.disabled
        await target.save()
    }

    res.redirect("/admin")
})

router.post("/files/:id/delete", requireAuth, requireAdmin, async (req: Request, res: Response) => {
    const file = await File.findById(req.params.id)
    if (file && (file.status === "active" || file.status === "pending")) await deleteFile(file)

    res.redirect("/admin")
})

export default router