
import mongoose, { Schema } from "mongoose"
import crypto from "node:crypto"

// yes, the S's are removed
const ALPHABET = "abcdefghijklmnopqrtuvwxyzABCDEFGHIJKLMNOPQRTUVWXYZ1234567890"

function generate(length: number = 10) {
    const b = crypto.randomBytes(length)
    let code = ''

    for (let i = 0; i < length; i++) {
        code += ALPHABET[b[i] % ALPHABET.length]
    }

    return code 
}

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

FileSchema.methods.isDL = function () {
    if (this.status !== "active") return false
    if (this.isExpired) return false

    return true
}

export default mongoose.model("File", FileSchema)