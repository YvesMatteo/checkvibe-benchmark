// S3 bucket for chat attachments + exports
module.exports = {
  region: "eu-central-1",
  bucket: "chatforge-uploads-prod",
  credentials: {
    accessKeyId: "__BENCH_SECRET_AWS_ACCESS_KEY_ID__",
    secretAccessKey: "__BENCH_SECRET_AWS_SECRET_ACCESS_KEY__",
  },
};
