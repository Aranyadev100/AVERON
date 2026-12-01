import multer from "multer";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";

const storage = multer.diskStorage({
    destination: tmpdir(),
    filename: function (req, file, callback) {
        const extension = file.mimetype === "image/png" ? ".png"
            : file.mimetype === "image/webp" ? ".webp" : ".jpg";
        callback(null, `${randomUUID()}${extension}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 4 },
    fileFilter: (req, file, callback) => {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
            const error = new Error("Only JPEG, PNG, and WebP images are allowed");
            error.statusCode = 400;
            return callback(error);
        }
        return callback(null, true);
    },
});

export default upload;