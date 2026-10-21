
import { Router, Request, Response } from "express"
import { getSettings } from "@/utils/settings.ts"
import * as client from "openid-client"
import { getOIDC } from "@/src/OIDC.ts"
import User from "@/models/User.ts"
import crypto from "node:crypto"

const router = Router()
const redirectUri = () => `${process.env.BASE_URL ?? "http://localhost:3000"}/oidc/callback`

function limitsFor(map: any, groups: string[]) {
    if (!map || typeof map !== "object") return null

    let out: { maxUploadLimit: number | null, maxStorageLimit: number | null, maxDays: number | null } | null = null
    for (const group of groups) {
        const l = map[group]
        if (!l) continue

        out ??= { maxUploadLimit: null, maxStorageLimit: null, maxDays: null }
        if (l.maxUploadLimit && (!out.maxUploadLimit || l.maxUploadLimit > out.maxUploadLimit)) {
            out.maxUploadLimit = l.maxUploadLimit
        }

        if (l.maxStorageLimit && (!out.maxStorageLimit || l.maxStorageLimit > out.maxStorageLimit)) {
            out.maxStorageLimit = l.maxStorageLimit
        }

        if (l.maxDays && (!out.maxDays || l.maxDays > out.maxDays)) {
            out.maxDays = l.maxDays
        }
    }

    return out
}

async function uniqueUser(base: string) {
    const clean = base.toLowerCase().replace(/[^a-z0-9_.-]/g, "") || "quack"
    if (!(await User.findOne({ user: clean }))) return clean

    return `${clean}-${crypto.randomBytes(3).toString("hex")}`
}

router.get("/oidc", async (req: Request, res: Response) => {
    const config = await getOIDC()
    if (!config) return res.redirect("/login")

    const state = client.randomState()
    const nonce = client.randomState()
    ;(req.session as any).oidc = { state, nonce }

    res.redirect(client.buildAuthorizationUrl(config, {
        redirect_uri: redirectUri(),
        scope: "openid email profile",
        state,
        nonce
    }).href)
})

router.get("/oidc/callback", async (req: Request, res: Response) => {
    const config = await getOIDC()
    const pending = (req.session as any).oidc
    if (!config || !pending) return res.redirect("/login")

    delete (req.session as any).oidc

    const tokens = await client.authorizationCodeGrant(
        config,
        new URL(req.originalUrl, redirectUri()),
        { expectedState: pending.state, expectedNonce: pending.nonce }
    )

    const claims = tokens.claims()
    const email = String(claims?.email ?? "").toLowerCase()
    if (!claims?.sub || !email) {
        return res.status(400).render("auth/login", { err: "identity provider did not return an email" })
    }

    const raw = (claims as Record<string, unknown>)[process.env.OIDC_GROUPS_CLAIM || "groups"]
    const groups = Array.isArray(raw) ? raw.map(String) : []

    const settings = await getSettings()
    const limits = limitsFor(settings?.oidcGroupLimits, groups)

    let user = await User.findOne({ $or: [{ oidcSub: claims.sub }, { email }] })

    if (!user) {
        if (!settings?.allowRegistering) return res.status(403).render("auth/login", { err: "registering is currently disabled" })
        const isFirst = (await User.estimatedDocumentCount()) === 0

        user = await User.create({
            user: await uniqueUser(String(claims.preferred_username || email.split("@")[0])),
            email,
            groups,
            pass: crypto.randomUUID(),
            oidcSub: claims.sub,
            limits: limits ?? undefined,
            role: isFirst ? "admin" : "user"
        })
    } else {
        user.oidcSub = String(claims.sub)
        user.groups = groups

        if (limits) user.limits = limits

        await user.save()
    }

    if (user.disabled) return res.status(403).render("auth/login", { err: "your account is disabled" })

    req.session.userId = user._id.toString()
    req.session.role = user.role

    res.redirect("/")
})

export default router