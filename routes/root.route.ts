
import { Router, Request, Response } from "express"

const router = Router()

router.get("/", (res: Response, req: Request) => {
    res.render("index")
})

export default router