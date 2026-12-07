const { v2: cloudinary } = require("cloudinary");
const fs = require("fs");
const path = require("path");

function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

/**
 * Uploads a receipt image Buffer to Cloudinary when configured, returning the
 * persistent HTTPS secure_url. Falls back to local /uploads disk storage in
 * local dev if Cloudinary env vars are not set.
 */
async function uploadReceiptBuffer(buffer, originalname = "receipt.jpg") {
  if (isCloudinaryConfigured()) {
    return await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "kaji-receipts",
          resource_type: "image",
        },
        (error, result) => {
          if (error) return reject(error);
          resolve(result.secure_url);
        }
      );
      stream.end(buffer);
    });
  }

  const uploadsDir = path.join(__dirname, "..", "uploads");
  fs.mkdirSync(uploadsDir, { recursive: true });
  const ext = path.extname(originalname) || ".jpg";
  const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
  fs.writeFileSync(path.join(uploadsDir, uniqueName), buffer);
  return uniqueName;
}

module.exports = {
  isCloudinaryConfigured,
  uploadReceiptBuffer,
};
