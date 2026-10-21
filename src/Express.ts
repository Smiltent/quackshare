
import rootMiddleware from "@/middlewares/root.middleware.ts"
import express, { Request, Response } from "express"
import expressLayouts from "express-ejs-layouts"
import MongoStore from "connect-mongo"
import getIcon from "@/utils/icon.ts"
import session from "express-session"
import path from "node:path"

import accountRoute from "@/routes/account.route.ts"
import uploadRoute from "@/routes/file.route.ts"
import adminRoute from "@/routes/admin.route.ts"
import rootRoute from "@/routes/root.route.ts"
import oidcRoute from "@/routes/oidc.route.ts"
import authRoute from "@/routes/auth.route.ts"

export default class Express {
    private app: express.Express

    constructor(private port: string | number = 3000) {
        this.app = express()
        this.i()
    }

    private async i() {
        await this.middleware()
        await this.public()
        await this.routes()
        this.start()
    }

    private async public() {
        this.app.use(
            "/public",
            express.static(path.join(import.meta.dirname!, "..", "public"), {
                etag: process.env.NODE_ENV !== "dev",
                lastModified: process.env.NODE_ENV !== "dev",
                maxAge: process.env.NODE_ENV !== "dev" ? '60s' : 0
            })
        )
    }

    private async middleware() {
        this.app.use(expressLayouts)
        this.app.use(express.json())
        this.app.use(express.urlencoded({ extended: true }))

        this.app.use(session({
            secret: process.env.SESSION_SECRET!,
            resave: false,
            saveUninitialized: false,
            store: MongoStore.create({
                mongoUrl: process.env.MONGO_URI,
                collectionName: "sessions"
            }),
            cookie: {
                httpOnly: true,
                secure: process.env.NODE_ENV === "prod",
                maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
            }
        }))

        this.app.locals.getIcon = getIcon

        this.app.set("view engine", "ejs")
        this.app.set("layout", "components/$layout")

        this.app.use(rootMiddleware)
    }

    private async routes() {
        this.app.use("/", uploadRoute)
        this.app.use("/", oidcRoute)
        this.app.use("/", authRoute)
        this.app.use("/", rootRoute)

        this.app.use("/admin", adminRoute)
        this.app.use("/account", accountRoute)

        this.app.use((_req: Request, res: Response) => {
            res.status(404).render("error", {
                status: 404,
                message: "requested page could not be found"
            })
        })
    }

    private async start() {
        this.app.listen(this.port, () => {
            console.info(`Server started on http://0.0.0.0:${this.port}`)
        })
    }
}