
import { Router, Request, Response } from "express"
import { getSettings } from "@/utils/settings.ts"
import Invite from "@/models/Invite.ts"
import User from "@/models/User.ts"
import bcrypt from "bcrypt"

const router = Router()

router.get("/register",  (_req: Request, res: Response) => {
    res.render("register")
})

router.post("/register", async (req: Request, res: Response) => {
    const settings = await getSettings()
    const { user, pass, invite } = req.body

    if (!settings) return res.status(500).render("register", { err: "unable to load settings" })
    if (!settings.allowRegistering) return res.status(400).render("register", { err: "registering is currently disabled" })

    if (settings.registeringInviteOnly) {
        if (!invite) return res.status(400).render("register", { err: "an invite code is required"})
        
        const valid = await Invite.findOne({ code: invite })
        if (!valid || valid.used >= valid.uses) return res.status(400).render("register", { err: "invalid or fully used invite code" })

        await Invite.findByIdAndUpdate(valid._id, { $inc: { used: 1 } })
        req.body._inviteOwner = invite.owner
    }

    if (!user || !pass) return res.status(400).render("register", { err: "username and password are required" })
    
    const exists = await User.findOne({ user: user.toLowerCase().trim() })
    if (exists) return res.status(409).render("register", { err: "username is already taken" })

    const neww = await User.create({ user, pass, invitedBy: req.body._inviteOwner ?? null })
    req.session.userId = neww._id.toString()
    req.session.role = neww.role

    res.redirect("/")
})

router.get("/login", (_req: Request, res: Response) => {
    res.render("login")
})

router.post("/login", async (req: Request, res: Response) => {
    const { user, pass } = req.body
    if (!user || !pass) return res.status(400).render("login", { err: "username and password are required" })

    const found = await User.findOne({ user: user.toLowerCase().trim() })
    if (!found || found.disabled) return res.status(401).render("login", { err: "invalid credentials" })

    const valid = await bcrypt.compare(pass, found.pass)
    if (!valid) return res.status(401).render("login", { err: "invalid credentials" })

    req.session.userId = found._id.toString()
    req.session.role = found.role

    res.redirect("/")
})

router.post("/logout", (req: Request, res: Response) => {
    req.session.destroy(() => {
        res.redirect("/login")
    })
})


export default router