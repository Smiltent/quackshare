
import { getSettings } from "@/utils/settings.ts"
import User from "@/models/User.ts"

let notified = false

export async function checkStorageAndNotify() {
    const settings = await getSettings()
    if (!settings?.enableWebhookNotifications || !settings.webhookUrl || !settings.storageLimit) return

    const used = (await User.aggregate([{ $group: { _id: null, t: { $sum: "$usedStorage" } } } ]))[0]?.t ?? 0

    const pct = used / settings.storageLimit * 100
    if (pct >= settings.webhookNotifyAt && !notified) {
        notified = true

        await fetch(settings.webhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: `quackshare storage at ${(used / 2**30).toFixed(1)}GB / ${(settings.storageLimit / 2**30).toFixed(0)} GB (${pct.toFixed(0)}%)` })
        }).catch(() => {})
    }

    if (pct < settings.webhookNotifyAt - 5) notified = false
}