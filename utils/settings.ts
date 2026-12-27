
import { Settings, SettingsData } from "@/models/Settings.ts"

let cache: SettingsData | null = null

export async function getSettings() {
    if (!cache) {
        const doc = await Settings.findOneAndUpdate(
            { key: "global" },
            { $setOnInsert: { key: "global" }},
            { upsert: true, returnDocument: 'after', lean: true }
        )

        cache = Settings.hydrate(doc).toObject()
    }

    return cache
}

export async function updateSettings(patch: Partial<SettingsData>) {
    const updated = await Settings.findOneAndUpdate(
        { key: "global" },
        { $set: patch },
        { upsert: true, new: true, lean: true, runValidators: true }
    )

    cache = updated
    return updated
}