
import type { NextFunction, Request, Response } from "express"
import { getSettings } from "@/utils/settings.ts"
import getIP from "../utils/ip.ts"

export default async function root(req: Request, res: Response, next: NextFunction) {
    const ip = getIP(req)
    res.locals.settings = await getSettings()

    res.on("finish", () => {
        console.debug(`${ip} | ${req.method} ${res.statusCode} ${req.originalUrl}`)
    })

    next()
}