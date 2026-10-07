
import Express from "./src/Express.ts"
import Mongo from "@/src/Mongo.ts"

async function main() {
	const db = new Mongo()
	await db.ready

	new Express()
}
main()