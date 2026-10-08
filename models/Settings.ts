
import mongoose, { Schema, InferSchemaType } from "mongoose"

const SettingsSchema = new Schema({
    key: { type: String, default: "global", unique: true },
    
    allowUnauthorizedUserUpload: { type: Boolean, default: false },
    allowRegistering: { type: Boolean, default: true },
    registeringInviteOnly: { type: Boolean, default: false },

    // default - 1GB & 7d
    unauthenticatedMaxUploadLimit: { type: Number, default: 2**30, min: 0 },
    unauthenticatedMaxDays: { type: Number, default: 7, min: 0 },

    // default - 10GB & 30d
    authenticatedMaxUploadLimit: { type: Number, default: (2**30)*10, min: 0 },
    authenticatedMaxDays: { type: Number, default: 30, min: 0 }

}, { timestamps: true })

export type SettingsData = InferSchemaType<typeof SettingsSchema>
export const Settings = mongoose.model("Settings", SettingsSchema)
