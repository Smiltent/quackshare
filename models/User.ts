
import mongoose, { Schema } from "mongoose"
import bcrypt from "bcrypt"

const UserSchema = new Schema({
    user: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    pass: { type: String, required: true },

    role: { type: String, enum: ["user", "admin"], default: "user" },
    invitedBy: { type: mongoose.Types.ObjectId, ref: "User" },

    limits: {
        maxUploadLimit: { type: Number, default: null, min: 0 },
        maxStorageLimit: { type: Number, default: null, min: 0 },
        maxDays: { type: Number, default: null, min: 1 },
    },

    oidcSub: { type: String, default: null, index: true },
    groups: { type: [ String ], default: [] },

    usedStorage: { type: Number, default: 0, min: 0 },
    disabled: { type: Boolean, default: false }
}, { timestamps: true })

UserSchema.pre("save", async function () {
    if (!this.isModified("pass")) return
    this.pass = await bcrypt.hash(this.pass, 12)
})

export default mongoose.model("User", UserSchema)
