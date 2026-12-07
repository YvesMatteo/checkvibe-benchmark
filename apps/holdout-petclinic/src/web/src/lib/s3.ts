import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

const s3 = new S3Client({
  region: import.meta.env.VITE_AWS_REGION,
  credentials: {
    accessKeyId: import.meta.env.VITE_AWS_ACCESS_KEY_ID,
    secretAccessKey: import.meta.env.VITE_AWS_SECRET_ACCESS_KEY,
  },
})

export async function uploadPetPhoto(petId: number, file: File) {
  const key = `pets/${petId}/${Date.now()}-${file.name}`
  await s3.send(new PutObjectCommand({ Bucket: import.meta.env.VITE_AWS_BUCKET, Key: key, Body: file, ContentType: file.type }))
  return key
}
