
import * as client from "openid-client"

let config: client.Configuration | null = null

export async function getOIDC() {
    if (!process.env.OIDC_ISSUER) return null

    if (!config) {
        config = await client.discovery(
            new URL(process.env.OIDC_ISSUER),
            process.env.OIDC_CLIENT_ID!,
            process.env.OIDC_CLIENT_SECRET!
        )
    }

    return config
}