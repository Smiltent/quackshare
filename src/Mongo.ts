
import mongoose from "mongoose"

export default class Mongo {
    public ready: Promise<void>

    constructor(private uri: string = process.env.MONGO_URI!) {
        this.ready = this.connect()
    }

    private async connect() {
        try {
            console.debug("Connecting to Database...")
            mongoose.connect(this.uri, {
                maxPoolSize: 20
            })

            console.info("Connected to Database!")
        } catch (_err) {
            console.error("Failed to connect to Database, exiting...")
            process.exit(0)
        }
    }
}