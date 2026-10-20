
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

export default class S3 {
    private client: S3Client
    private bucket: string

    constructor() {
        this.bucket = process.env.S3_BUCKET!

        this.client = new S3Client({
            region: process.env.S3_REGION!,
            endpoint: process.env.S3_ENDPOINT!,
            credentials: {
                accessKeyId: process.env.S3_ACCESS_KEY!,
                secretAccessKey: process.env.S3_SECRET_KEY!
            },
            forcePathStyle: true
        })
    }

    public async upload(buffer: Buffer, mime: string, name: string) {
        const key = `${Date.now()}-${crypto.randomUUID()}/${name}`

        await this.client.send(new PutObjectCommand({
            Bucket: this.bucket,
            Key: key,
            Body: buffer,
            ContentType: mime
        }))

        return key
    }

    public async get(key: string) {
        const res = await this.client.send(new GetObjectCommand({
            Bucket: this.bucket,
            Key: key
        }))

        return res
    }

    public newKey(name: string) {
        return `${Date.now()}-${crypto.randomUUID()}/${name.replace(/[\//]/g, "_")}`
    }

    public async getPresignedUrl(key: string, filename: string, expiresIn: number = 3600) {
        const command = new GetObjectCommand({
            Bucket: this.bucket,
            Key: key,
            ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`
        })

        return getSignedUrl(this.client, command, { expiresIn })
    }

    public async getPresignedPutUrl(key: string, mime: string, expiresIn: number = 3600) {
        const command = new PutObjectCommand({
            Bucket: this.bucket,
            Key: key,
            ContentType: mime
        })

        return getSignedUrl(this.client, command, { expiresIn })
    }

    public async head(key: string) {
        return this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }))
    }

    public async delete(key: string) {
        await this.client.send(new DeleteObjectCommand({
            Bucket: this.bucket,
            Key: key
        }))
    }

    public get bucketName() {
        return this.bucket
    }
}