import express from "express";
import {
    scheduleVariant,
    rescheduleVariant,
    getSchedules
} from "../controllers/scheduleController.js";

import {
    createPost,
    getPosts,
    generatePostVariants,
} from "../controllers/postController.js";

import {
    validateVariant,
    approveVariant,
    rejectVariant,
} from "../controllers/variantController.js";

const router = express.Router();

// POST APIs
router.post("/", createPost);
router.get("/", getPosts);

// AI generation
router.post("/:id/generate", generatePostVariants);
// SCHEDULING
router.post("/variants/:id/schedule", scheduleVariant);
router.get("/schedules", getSchedules);

// Variant validation
router.patch("/variants/:id/validate", validateVariant);
router.patch("/schedules/:id/reschedule", rescheduleVariant);

// Approval and rejection
router.patch("/variants/:id/approve", approveVariant);
router.patch("/variants/:id/reject", rejectVariant);

export default router;