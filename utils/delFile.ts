

import type { HydratedDocument, InferSchemaType } from "mongoose"
import User from "@/models/User.ts"
import File from "@/models/File.ts"
import { s3 } from "@/index.ts"

type FileDoc = HydratedDocument<InferSchemaType<typeof File.schema>>

export async function deleteFile(file: FileDoc, status: "expired" | "deleted" = "deleted") {
    const wasActive = file.status === "active"
    if (file.status === "deleted") return

    await s3.delete(file.s3!.key).catch(() => {})

    if (!await File.findOneAndUpdate(
        { _id: file._id, status: file.status },
        { $set: { status } }
    )) return
    
    // file.status = status
    // await file.save()

    if (wasActive && file.owner) {
        await User.findByIdAndUpdate(file.owner, { $inc: { usedStorage: -file.sizeInBytes } })
    }
}