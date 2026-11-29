import multer from "multer";
import { memoryStorage } from "../utils/multerMemory.js";

const fileFilter = (req, file, cb) => {
    const allowed = ["application/pdf", "image/jpeg", "image/png"];
    if (!allowed.includes(file.mimetype)) {
        return cb(new Error("Only PDF, JPG, and PNG files are allowed"));
    }
    cb(null, true);
};

const recyclerUpload = multer({
    storage: memoryStorage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

export default recyclerUpload;