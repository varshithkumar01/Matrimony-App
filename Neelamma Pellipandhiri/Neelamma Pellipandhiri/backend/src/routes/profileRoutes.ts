import { Router } from 'express';
import multer from 'multer';
import path from 'path';
// --- IMPORT getSingleProfile ---
import { getProfiles, getSingleProfile } from '../controllers/profileController';
import { uploadProfilePicture, updateProfileInterests, getMyProfile } from '../controllers/userProfileController';
import { protect } from '../middleware/authMiddleware';

const router = Router();
// ... multer config remains the same
const storage = multer.diskStorage({ destination: (req, file, cb) => cb(null, 'uploads/'), filename: (req, file, cb) => cb(null, `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`), });
const fileFilter = (req: any, file: any, cb: any) => { const allowedTypes = /jpeg|jpg|png|gif/; if (allowedTypes.test(file.mimetype) && allowedTypes.test(path.extname(file.originalname).toLowerCase())) { return cb(null, true); } cb('Error: File type not allowed! Only images are allowed.'); };
const upload = multer({ storage, fileFilter });

router.get('/me', protect, getMyProfile);
// --- NEW ROUTE TO GET A SINGLE USER'S PROFILE BY ID ---
router.get('/:userId', protect, getSingleProfile);
router.get('/', protect, getProfiles);
router.put('/picture', protect, upload.single('profileImage'), uploadProfilePicture);
router.put('/interests', protect, updateProfileInterests);

export default router;