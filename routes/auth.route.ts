
import { Router, Request, Response } from "express"
import { getSettings } from "@/utils/settings.ts"
import Invite from "@/models/Invite.ts"
import User from "@/models/User.ts"
import bcrypt from "bcrypt"

const router = Router()

function slowDown() {
    return new Promise(r => setTimeout(r, 1000))
}

router.get("/register", (_req: Request, res: Response) => {
    res.render("auth/register")
})

router.post("/register", async (req: Request, res: Response) => {
    const { user, email, pass, invite } = req.body

    const settings = await getSettings()
    if (!settings) return res.status(500).render("auth/register", { err: "unable to load settings" })
    if (!settings.allowRegistering) return res.status(400).render("auth/register", { err: "registering is currently disabled" })

    if (settings.registeringInviteOnly) {
        if (!invite) return res.status(400).render("auth/register", { err: "an invite code is required"})
        
        const valid = await Invite.findOneAndUpdate(
            { code: invite, $expr: { $lt: ["$used", "$uses"] } },
            { $inc: { used: 1 } }
        )
        if (!valid) return res.status(400).render("auth/register", { err: "invalid or fully used invite code" })

        req.body._inviteOwner = valid.owner
    }

    if (!user || !email || !pass) return res.status(400).render("auth/register", { err: "username, email and password are required" })
    if (user == email) return res.status(400).render("auth/register", { err: "username cannot be the same as email" })
    
    const existsUser = await User.findOne({ user: user.toLowerCase().trim() })
    if (existsUser) return res.status(409).render("auth/register", { err: "username is already taken" })

    const existsMail = await User.findOne({ email: email.toLowerCase().trim() })
    if (existsMail) return res.status(409).render("auth/register", { err: "email is already taken" })

    const isFirst = (await User.estimatedDocumentCount()) === 0

    const neww = await User.create({ 
        user, 
        email, 
        pass, 
        invitedBy: req.body._inviteOwner ?? null,
        role: isFirst ? "admin" : "user"
    })

    req.session.userId = neww._id.toString()
    req.session.role = neww.role

    res.redirect("/")
})

router.get("/login", (_req: Request, res: Response) => {
    res.render("auth/login")
})

router.post("/login", async (req: Request, res: Response) => {
    const auth = String(req.body.auth ?? "").trim().toLowerCase()
    const pass = String(req.body.pass ?? "")

    if (!auth || !pass) return res.status(400).render("auth/login", { err: "identifier and password are required" })

    const found = await User.findOne({ 
        $or: [
            { user: auth },
            { email: auth }
        ]
    })

    if (!found) {
        await slowDown()
        return res.status(401).render("auth/login", { err: "invalid credentials" })
    }

    const valid = await bcrypt.compare(pass, found.pass)
    if (!valid) {
        await slowDown()
        return res.status(401).render("auth/login", { err: "invalid credentials" })
    }

    if (found.disabled) return res.status(403).render("auth/login", { err: "your account is disabled" })

    req.session.userId = found._id.toString()
    req.session.role = found.role

    res.redirect("/")
})

router.post("/logout", (req: Request, res: Response) => {
    req.session.destroy(() => {
        res.locals.authenticated = {}
        res.redirect("/")
    })
})

export default router