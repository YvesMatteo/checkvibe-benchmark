const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const awsConfig = require("../config/aws");

const s3 = new S3Client({ region: awsConfig.region, credentials: awsConfig.credentials });

async function putExport(key, body) {
  await s3.send(new PutObjectCommand({ Bucket: awsConfig.bucket, Key: key, Body: body, ContentType: "application/json" }));
  return `https://${awsConfig.bucket}.s3.${awsConfig.region}.amazonaws.com/${key}`;
}

module.exports = { putExport };
