import multer from "multer";

// Store file in memory as a Buffer, not on disk — we forward it straight to Cloudinary
const storage = multer.memoryStorage();

export const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
});