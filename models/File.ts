
import { generate } from "@/utils/generateString.ts"
import mongoose, { Schema } from "mongoose"

const FileSchema = new Schema({
    owner: { type: mongoose.Types.ObjectId, ref: "User", index: true },

    url: { type: String, required: true, unique: true, default: () => generate()},

    originalName: { type: String, required: true, trim: true },
    mimeType: { type: String, default: "" },
    sizeInBytes: { type: Number, required: true, min: 0 },
    sha256: { type: String },

    s3: {
        bucket: { type: String, required: true },
        key: { type: String, required: true }
    },

    status: {
        type: String,
        enum: ["pending", "active", "expired", "deleted"],
        default: "pending",
        index: true
    },

    expiresAt: { type: Date, required: true, index: true }

    // TODO: maybe later on, add download count? password? max downloads? password? 
}, { timestamps: true })

FileSchema.index({ status: 1, expiresAt: 1 })
FileSchema.statics.generateCode = generate

FileSchema.virtual("isExpired").get(function () {
    return this.status === "expired" || this.expiresAt <= new Date()
})

export default mongoose.model("File", FileSchema)