
import type { NextFunction, Request, Response } from "express"
import { getSettings } from "@/utils/settings.ts"
import User from "@/models/User.ts"
import getIP from "@/utils/ip.ts"

export default async function root(req: Request, res: Response, next: NextFunction) {
    const ip = getIP(req)
    const settings = await getSettings()

    res.locals.settings = settings
    res.locals.oidcEnabled = !!process.env.OIDC_ISSUER
    res.locals.authenticated = undefined

    if (settings && !req.path.startsWith("/public") && req.session?.userId) {
        const user = await User.findById(req.session?.userId).lean()
        
        if (user) {
            const limit = user.limits?.maxUploadLimit ?? settings.authenticatedMaxUploadLimit

            res.locals.authenticated = user

            if (limit > 0 && user.usedStorage >= limit) {
                res.locals.warning = `you have reached your account limit (${(user.usedStorage / 2**20).toFixed(0)}MB / ${(limit / 2**20).toFixed(0)}MB)`
            } else if (user.role === "admin" && settings.storageLimit > 0) {
                const used = (await User.aggregate([{ $group: { _id: null, total: { $sum: "$usedStorage" } } }]))[0]?.total ?? 0

                if (used >= settings.storageLimit) {
                    res.locals.warning = `global storage limit passed (${(used / 2**30).toFixed(1)}GB / ${(settings.storageLimit / 2**30).toFixed(0)}GB)`
                }
            }
        }
    }

    res.on("finish", () => {
        console.debug(`${ip} | ${req.method} ${res.statusCode} ${req.originalUrl}`)
    })

    next()
}