
import mongoose, { Schema, InferSchemaType } from "mongoose"

const SettingsSchema = new Schema({
    key: { type: String, default: "global", unique: true },
    
    allowUnauthorizedUserUpload: { type: Boolean, default: true },
    allowRegistering: { type: Boolean, default: true },
    registeringInviteOnly: { type: Boolean, default: false },
    storageLimit: { type: Number, default: 1000 * 2**30, min: 0 },
    oidcGroupLimits: { type: Schema.Types.Mixed, default: {} },

    // notifications
    enableWebhookNotifications: { type: Boolean, default: false },
    webhookNotifyAt: { type: Number, default: 85, min: 1, max: 100 },
    webhookUrl: { type: String, defualt: "", trim: true },

    // default - 200MB & 7d
    unauthenticatedMaxUploadsPerIPPerDay: { type: Number, default: 0, min: 0 },
    unauthenticatedMaxUploadLimit: { type: Number, default: (25 * 2**23), min: 0 },
    unauthenticatedMaxDays: { type: Number, default: 7, min: 0 },

    // default - 1GB & 30d
    authenticatedMaxUploadsPerIPPerDay: { type: Number, default: 0, min: 0 },
    authenticatedMaxStorageLimit: { type: Number, default: 2**30, min: 0 },
    authenticatedMaxUploadLimit: { type: Number, default: 2**30, min: 0 },
    authenticatedMaxDays: { type: Number, default: 30, min: 0 }
}, { timestamps: true })

export type SettingsData = InferSchemaType<typeof SettingsSchema>
export const Settings = mongoose.model("Settings", SettingsSchema)
