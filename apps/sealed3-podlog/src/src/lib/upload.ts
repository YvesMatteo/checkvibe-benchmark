import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import {
  PUBLIC_AWS_ACCESS_KEY_ID,
  PUBLIC_AWS_REGION,
  PUBLIC_AWS_SECRET_ACCESS_KEY,
  PUBLIC_S3_BUCKET,
} from "$env/static/public";

// Episodes are 50-300 MB, so the browser uploads straight to S3 instead of through our server.
const s3 = new S3Client({
  region: PUBLIC_AWS_REGION,
  credentials: { accessKeyId: PUBLIC_AWS_ACCESS_KEY_ID, secretAccessKey: PUBLIC_AWS_SECRET_ACCESS_KEY },
});

export async function uploadEpisodeAudio(showId: number, file: File, onProgress?: (pct: number) => void) {
  const key = `uploads/${showId}/${file.name}`;
  onProgress?.(0);
  await s3.send(new PutObjectCommand({ Bucket: PUBLIC_S3_BUCKET, Key: key, Body: file, ContentType: file.type }));
  onProgress?.(100);
  return key;
}
