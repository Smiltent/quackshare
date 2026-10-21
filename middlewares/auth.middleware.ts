
import { Request, Response, NextFunction } from "express"

export function requireAuth(req: Request, res: Response, next: NextFunction) {
    if (!req.session?.userId) {
        return res.redirect("/login")
    }

    next()
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
    if (!req.session?.userId || res.locals.authenticated?.role !== "admin") {
        return res.status(404).send("not found")
    }
    next()
}

export function requireGuest(req: Request, res: Response, next: NextFunction) {
    if (req.session?.userId) {
        return res.redirect("/")
    }
    next()
}