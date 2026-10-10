
import crypto from "node:crypto"

// yes, the S's are removed
const ALPHABET = "abcdefghijklmnopqrtuvwxyzABCDEFGHIJKLMNOPQRTUVWXYZ1234567890"

export function generate(length: number = 10) {
    const b = crypto.randomBytes(length)
    let code = ''

    for (let i = 0; i < length; i++) {
        code += ALPHABET[b[i] % ALPHABET.length]
    }

    return code 
}