
import { Router, Request, Response } from "express"
import { getSettings } from "@/utils/settings.ts"
import User from "@/models/User.ts"
import File from "@/models/File.ts"
import crypto from "node:crypto"
import { s3 } from "@/index.ts"
import multer from "multer"

// TODO: later Smil, make sure you test that this would actually work?
// TODO: I am 99.99% sure that this wont work
const s = await getSettings()

const router = Router()
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: s!.maxUploadLimit * (1024 ** 2)
    }
})

router.post("/upload", upload.single("file"), async (req: Request, res: Response) => {
    const settings = await getSettings()
    if (!settings) return res.status(500).render("index", { err: "unable to load settings" })

    const isAuth = !!req.session?.userId
    const user = isAuth ? await User.findById(req.session.userId) : null

    if (!isAuth && !settings?.allowUnauthorizedUserUpload) {
        return res.status(401).render("index", { err: "unauthenticated users cannot upload" })
    }

    // unnessesary yapping alert
    if (user?.disabled) return res.status(403).render("index", { err: "your account is disabled. you shouldn't of done what you did to get your account disabled, you know? to be fair, I dont even know what you did, I'm just the developer who decided to make this error message really.. really... REALLY long as I was bored during my internship. anyways, while I am here, might aswell tell you, that you SHOULD NOT go to https://<this websites url>/bananabread. if you do, you will be met with a 404 error, as I didn't place anything there" })
    if (!req.file) return res.status(400).render("index", { err: "no file provided" })

    let maxUploadLimit: number
    let maxDays: number

    if (user) {
        maxUploadLimit = user.limits?.maxUploadLimit ?? settings.authenticatedMaxUploadLimit
        maxDays = user.limits?.maxDays ?? settings.authenticatedMaxDays
    } else {
        maxUploadLimit = settings.unauthenticatedMaxUploadLimit
        maxDays = settings.unauthenticatedMaxDays
    }

    if (req.file.size > maxUploadLimit) {
        const limit = (maxUploadLimit / 1024 / 1024).toFixed()
        return res.status(413).render("upload", { err: `file exceeds max upload size of ${limit}MB` })
    }

    let days = parseInt(req.body.days) || 7
    if (days < 1) days = 1
    if (days > maxDays) days = maxDays

    const sha256 = crypto.createHash("sha256").update(req.file.buffer).digest("hex")
    const key = await s3.upload(req.file.buffer, req.file.mimetype, req.file.originalname)

    await File.create({
        owner: user?._id ?? null,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        sizeInBytes: req.file.size,
        sha256,
        s3: {
            bucket: s3.bucketName,
            key
        },
        status: "active",
        expiresAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000)
    })

    if (user) {
        await User.findByIdAndUpdate(user._id, { $inc: { usedStorage: req.file.size } })
    }

    res.redirect(`/`)
})

router.get("/f/:code", async (req: Request, res: Response) => {
    const file = await File.findOne({ url: req.params.code })

    if (!file || !file.s3 || file.status !== "active" || file.expiresAt <= new Date()) return res.status(404).send("file not found or has expired")

    const ua = (req.headers["user-agent"] || "").toLowerCase()
    const isCLI = ua.startsWith("curl") || ua.startsWith("wget")

    if (isCLI) {
        const obj = await s3.get(file.s3.key)
        if (!obj.Body) return res.status(500).send("failed to retrieve file")

        res.set({
            "Content-Type": file.mimeType || "application/octet-stream",
            "Content-Disposition": `attachment; filename="${encodeURIComponent(file.originalName)}"`,
            "Content-Length": file.sizeInBytes.toString()
        })

        const stream = obj.Body as NodeJS.ReadableStream
        stream.pipe(res)
    } else {
        const dl = await s3.getPresignedUrl(file.s3.key)
        res.render("download", { file, dl })
    }
})

export default router