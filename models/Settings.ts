
import mongoose, { Schema, InferSchemaType } from "mongoose"

const SettingsSchema = new Schema({
    key: { type: String, default: "global", unique: true },
    
    allowUnauthorizedUserUpload: { type: Boolean, default: true },
    allowRegistering: { type: Boolean, default: true },
    registeringInviteOnly: { type: Boolean, default: false },
    webhookUrl: { type: String, defualt: "", trim: true },
    storageLimit: { type: Number, default: 1000 * 2**30, min: 0 },
    oidcGroupLimits: { type: Schema.Types.Mixed, default: {} },

    // used for limiting how much can be uploaded MAXIMUM - even for admins
    maxUploadLimit: { type: Number, default: 2**30, min: 0 },

    // default - 200MB & 7d
    unauthenticatedMaxUploadLimit: { type: Number, default: (25 * 2**23), min: 0 },
    unauthenticatedMaxDays: { type: Number, default: 7, min: 0 },

    // default - 1GB & 30d
    authenticatedMaxUploadLimit: { type: Number, default: 2**30, min: 0 },
    authenticatedMaxDays: { type: Number, default: 30, min: 0 }
}, { timestamps: true })

export type SettingsData = InferSchemaType<typeof SettingsSchema>
export const Settings = mongoose.model("Settings", SettingsSchema)
