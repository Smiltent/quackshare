
import { checkStorageAndNotify } from "@/utils/notify.ts"
import { deleteFile } from "@/utils/delFile.ts"
import Express from "./src/Express.ts"
import File from "@/models/File.ts"
import Mongo from "@/src/Mongo.ts"
import S3 from "@/src/S3.ts"

export let s3: S3

async function sweepExpiredFiles() {
	const exp = await File.find({ status: "active", expiresAt: { $lte: new Date() } })
	const stale = await File.find({ status: "pending", createdAt: { $lt: new Date(Date.now() - 60 * 60 * 1000) } })

	try {
		for (const file of [...exp, ...stale]) {
			const head = await s3.head(file.s3!.key).catch(() => null)
			if (head && (head.ContentLength ?? 0) > 5 * 2**30) {
				console.warn(`oversized orphan: ${file.s3!.key} ${(head.ContentLength! / 2**30).toFixed(1)}GB`)
			}
			
			await deleteFile(file, file.status === "pending" ? "deleted" : "expired")
		}
	} catch (err) {
		console.error(`sweep failed, retrying in an hour - ${err}`)
	}

	if (exp.length || stale.length) {
		console.info(`expired ${exp.length} file(s), cleaned ${stale.length} abandoned file(s)`)
	}
	
	await checkStorageAndNotify()
}

async function main() {
	const db = new Mongo()
	await db.ready

	s3 = new S3()

	sweepExpiredFiles()
	setInterval(sweepExpiredFiles, 60 * 60 * 1000)

	new Express()
}
main()