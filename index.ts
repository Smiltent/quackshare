
import Express from "./src/Express.ts"
import Mongo from "@/src/Mongo.ts"
import S3 from "@/src/S3.ts"

export let s3: S3

async function main() {
	const db = new Mongo()
	await db.ready

	s3 = new S3()

	new Express()
}
main()