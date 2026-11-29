import { v2 as cloudinary } from "cloudinary";
import { randomUUID } from "crypto";

// Ensure cloudinary.config has been called somewhere at server start
// e.g., in index.js or a separate config file:
// cloudinary.config({
//   cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
//   api_key: process.env.CLOUDINARY_API_KEY,
//   api_secret: process.env.CLOUDINARY_API_SECRET,
// });

/**
 * Upload a single file buffer to Cloudinary
 * @param {Buffer} buffer - file buffer from multer.memoryStorage
 * @param {string} folder - target folder in Cloudinary
 * @param {string} resourceType - 'image' or 'raw'
 * @param {string} publicId - optional, custom filename
 * @returns {Promise<string>} - secure URL of uploaded file
 */
export const uploadToCloudinary = (
    buffer,
    folder,
    resourceType = "image",
    originalName = null
) => {
    return new Promise((resolve, reject) => {
        const uniqueId = randomUUID();

        const publicId = originalName
            ? `${originalName.replace(/\.[^/.]+$/, "")}_${uniqueId}${resourceType === "raw" ? originalName.match(/\.[^/.]+$/)?.[0] || "" : ""
            }`
            : uniqueId;

        const stream = cloudinary.uploader.upload_stream(
            {
                folder,
                resource_type: resourceType,
                type: "upload",
                unique_filename: false,
                overwrite: false,
                public_id: publicId,
            },
            (error, result) => {
                if (error) return reject(error);
                resolve(result.secure_url);
            }
        );

        stream.end(buffer);
    });
};

/**
 * Upload multiple files
 * @param {Array} files - req.files from multer
 * @param {string} folder
 * @param {string} resourceType
 * @returns {Promise<Array>} - array of secure URLs
 */
export const uploadMultipleToCloudinary = async (files, folder, resourceType = "image") => {
    const uploadPromises = files.map(file =>
        uploadToCloudinary(file.buffer, folder, resourceType, file.originalname)
    );
    return Promise.all(uploadPromises);
};