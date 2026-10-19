
import { deleteFile } from "@/utils/delFile.ts"
import Express from "./src/Express.ts"
import File from "@/models/File.ts"
import Mongo from "@/src/Mongo.ts"
import S3 from "@/src/S3.ts"

export let s3: S3

async function sweepExpiredFiles() {
	const exp = await File.find({ status: "active", expiresAt: { $lte: new Date() } })

	for (const file of exp) {
		await deleteFile(file, "expired")
	}

	if (exp.length) {
		console.info(`sweep: expired ${exp.length} file(s)`)
	}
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