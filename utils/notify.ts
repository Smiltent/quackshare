
import { getSettings } from "@/utils/settings.ts"
import User from "@/models/User.ts"

export async function checkStorageAndNotify() {
    const settings = await getSettings()
    if (!settings?.webhookUrl || !settings?.storageLimit) return

    const used = (await User.aggregate([{ $group: { _id: null, t: { $sum: "$usedStorage" } } } ]))[0]?.t ?? 0
    if (used < settings.storageLimit * 0.9) return

    await fetch(settings.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: `quackshare storage at ${(used / 2**30).toFixed(1)}GB / ${(settings.storageLimit / 2**30).toFixed(0)} GB` })
    }).catch(() => {})
}