
import mongoose, { Schema } from "mongoose"
import { generate } from "@/utils/generateString.ts";

const InviteSchema = new Schema({
    owner: { type: mongoose.Types.ObjectId, ref: "User", index: true },
    code: { type: String, required: true, unique: true, default: () => `inv-${generate(16)}`},

    uses: { type: Number, required: true, min: 1, default: 1 },
    used: { type: Number, min: 0, default: 0 }
})

export default mongoose.model("Invite", InviteSchema)
