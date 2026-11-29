import multer from "multer";
import { memoryStorage } from "../utils/multerMemory.js";

const upload = multer({
    storage: memoryStorage,
    limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
    fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith("image/")) {
            return cb(new Error("Only image files are allowed"));
        }
        cb(null, true);
    }
});

export default upload;