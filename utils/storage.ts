
import File from "@/models/File.ts"

export async function getUsedStorage() {
    const [ res ] = await File.aggregate([
        { $match: { status: "active" }},
        { $group: { _id: null, total: { $sum: "$sizeInBytes" }}}
    ])

    return res?.total ?? 0
}