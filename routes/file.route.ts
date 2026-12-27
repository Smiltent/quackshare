
import { getUsedStorage } from "@/utils/storage.ts"
import { Router, Request, Response } from "express"
import { getSettings } from "@/utils/settings.ts"
import { createHash } from "node:crypto"
import User from "@/models/User.ts"
import File from "@/models/File.ts"
import getIP from "@/utils/ip.ts"
import { s3 } from "@/index.ts"
import bcrypt from "bcrypt"

const router = Router()

router.post("/upload/sign", async (req: Request, res: Response) => {
    const settings = await getSettings()
    if (!settings) return res.status(500).json({ err: "unable to load settings" })

    const isAuth = !!req.session?.userId
    const user = isAuth ? await User.findById(req.session.userId) : null

    if (!isAuth && !settings?.allowUnauthorizedUserUpload) {
        return res.status(401).json({ err: "unauthenticated users cannot upload" })
    }

    // unnessesary yapping alert
    if (user?.disabled) return res.status(403).json({ err: "your account is disabled. you shouldn't of done what you did to get your account disabled, you know? to be fair, I dont even know what you did, I'm just the developer who decided to make this error message really.. really... REALLY long as I was bored during my internship. anyways, while I am here, might aswell tell you, that you SHOULD NOT go to https://<this websites url>/bananabread. if you do, you will be met with a 404 error, as I didn't place anything there" })

    const { name, size, mime } = req.body
    if (!name || typeof size !== "number" || size <= 0) {
        return res.status(400).json({ err: "invalid file metadata" })
    }

    let maxUploadLimit: number
    let maxStorageLimit: number
    let maxDays: number
    let maxUploadsPerIP: number

    if (user) {
        maxUploadLimit = user.limits?.maxUploadLimit ?? settings.authenticatedMaxUploadLimit
        maxStorageLimit = user.limits?.maxStorageLimit ?? settings.authenticatedMaxStorageLimit
        maxDays = user.limits?.maxDays ?? settings.authenticatedMaxDays
        maxUploadsPerIP = settings.authenticatedMaxUploadsPerIPPerDay
    } else {
        maxUploadLimit = settings.unauthenticatedMaxUploadLimit
        maxStorageLimit = Infinity
        maxDays = settings.unauthenticatedMaxDays
        maxUploadsPerIP = settings.unauthenticatedMaxUploadsPerIPPerDay
    }

    if (size > maxUploadLimit) return res.status(413).json({ err: `file exceeds max upload size of ${(maxUploadLimit / 2**20).toFixed(0)}MB` })

    const ip = String(getIP(req) ?? "unknown")
    if (maxUploadsPerIP > 0) {
        const recent = await File.countDocuments({
            uploaderIP: ip,
            createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
        })

        if (recent >= maxUploadsPerIP) return res.status(429).json({ err: "daily upload limit reached for your IP" })
    }

    let days = parseInt(req.body.days) || 7
    if (days < 1) days = 1
    if (days > maxDays) days = maxDays

    if (user && user.usedStorage + size > maxStorageLimit) {
        return res.status(413).json({ err: "account storage limit reached" })
    }

    const maxDownload = parseInt(req.body.maxDownloads) || null
    const pw = typeof req.body.password === "string" && req.body.password ? req.body.password : null

    const key = s3.newKey(String(name))

    const file = await File.create({
        owner: user?._id ?? null,
        originalName: String(name),
        mimeType: String(mime || "application/octet-stream"),
        sizeInBytes: size,
        s3: {
            bucket: s3.bucketName,
            key
        },
        status: "pending",
        expiresAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000),

        uploaderIP: ip,
        maxDownloads: maxDownload && maxDownload > 0 ? maxDownload : null,
        password: pw ? await bcrypt.hash(pw, 10) : null
    })

    const uploadUrl = await s3.getPresignedPutUrl(key, file.mimeType)

    res.json({ uploadUrl, code: file.url })
})

router.post("/upload/complete", async (req: Request, res: Response) => {
    const file = await File.findOne({ url: String(req.body.code), status: "pending" })
    if (!file) return res.status(404).json({ err: "uploaded file not found" })

    let head
    try {
        head = await s3.head(file.s3!.key)
    } catch {
        return res.status(400).json({ err: "file never reached storage" })
    }

    const realSize = head.ContentLength ?? 0

    const settings = await getSettings()
    if (!settings) return res.status(500).json({ err: "unable to load settings" })

    const user = file.owner ? await User.findById(file.owner) : null
    const maxUploadLimit = user
        ? user.limits?.maxUploadLimit ?? settings.authenticatedMaxUploadLimit
        : settings.unauthenticatedMaxUploadLimit

    const maxStorageLimit = user?.limits?.maxStorageLimit ?? settings.authenticatedMaxStorageLimit
    const globalFull = settings.storageLimit > 0 && (await getUsedStorage()) + realSize > settings.storageLimit

    if (realSize > maxUploadLimit || globalFull || (user && user.usedStorage + realSize > maxStorageLimit)) {
        await s3.delete(file.s3!.key).catch(() => {})
        await file.deleteOne()
        
        return res.status(413).json({ err: "uploaded file exceeded the limit and was discarded" })
    }

    try { 
        const obj = await s3.get(file.s3!.key)
        const hash = createHash("sha256")

        for await (const chunk of obj.Body as NodeJS.ReadableStream) {
            hash.update(chunk)
        }

        file.sha256 = hash.digest("hex")
    } catch {}

    file.sizeInBytes = realSize
    file.status = "active"
    await file.save()

    if (user) {
        await User.findByIdAndUpdate(user._id, { $inc: { usedStorage: realSize } })
    }

    res.json({ url: `/f/${file.url}` })
})

router.get("/f/:code", async (req: Request, res: Response) => {
    const file = await File.findOne({ url: req.params.code })

    if (!file || !file.s3 || file.status !== "active" || file.expiresAt <= new Date()) 
        return res.status(404).send("file not found or has expired")

    if (file.maxDownloads != null && file.downloadCount >= file.maxDownloads) 
        return res.status(410).send("download limit reached")

    const ua = (req.headers["user-agent"] || "").toLowerCase()
    const isCLI = ua.startsWith("curl") || ua.startsWith("wget")

    if (file.password && !req.session[`pw_${file.url}`]) {
        // smil as of 27th of december here... what the fuck is this? i dont know if AI did this or I did this
        // if this was AI, then what the fuck did I prompt it with
        if (isCLI) return res.status(401).send("password required: POST /f/<code>/unlock with a cookie jar first ;p")

        return res.render("download", { file, locked: true, pwError: null })
    }

    if (isCLI) {
        file.downloadCount++
        await file.save()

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
        res.render("download", { file, locked: false, pwError: null })
    }
})

router.get("/f/:code/dl", async (req: Request, res: Response) => {
    const file = await File.findOne({ url: req.params.code, status: "active" })

    if (!file || !file.s3 || file.expiresAt <= new Date()) 
        return res.status(404).send("file not found our has expired")

    if (file.maxDownloads != null && file.downloadCount >= file.maxDownloads) 
        return res.status(410).send("download limit reached")

    if (file.password && !req.session[`pw_${file.url}`]) 
        return res.status(401).send("password required")

    file.downloadCount++
    await file.save()

    res.redirect(await s3.getPresignedUrl(file.s3.key, file.originalName))
})

router.post("/f/:code/unlock", async (req: Request, res: Response) => {
    const file = await File.findOne({ url: req.params.code })
    if (!file || !file.password) return res.redirect(`/f/${req.params.code}`)

    if (await bcrypt.compare(String(req.body.password ?? ""), file.password)) {
        req.session[`pw_${file.url}`] = true
        return res.redirect(`/f/${file.url}`)
    }

    res.render("download", { file, dl: null, locked: true, pwError: "wrong password" })
})

export default router