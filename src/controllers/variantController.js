import prisma from "../config/database.js";

// Default platform rules
const PLATFORM_DEFAULTS = {
    discord: {
        maxLength: 2000,
        maxHashtags: 10,
    },
    telegram: {
        maxLength: 4096,
        maxHashtags: 10,
    },
    x: {
        maxLength: 280,
        maxHashtags: 2,
    },
    linkedin: {
        maxLength: 3000,
        maxHashtags: 5,
    },
};

// VALIDATE SOCIAL MEDIA CONTENT
export const validateVariant = async(req, res) => {
    try {
        const { id } = req.params;

        const variant = await prisma.variant.findUnique({
            where: { id },
        });

        if (!variant) {
            return res.status(404).json({
                success: false,
                message: "Variant not found",
            });
        }

        if (variant.status !== "DRAFT") {
            return res.status(400).json({
                success: false,
                message: "Only draft variants can be validated",
            });
        }

        const platform = variant.platform.toLowerCase();
        const defaults = PLATFORM_DEFAULTS[platform];

        if (!defaults) {
            return res.status(400).json({
                success: false,
                message: `Unsupported platform: ${platform}`,
            });
        }

        // Fetch platform configuration
        const config = await prisma.platformConfig.findUnique({
            where: { platform },
        });

        const rules = {
            maxLength: config && config.maxLength ?
                config.maxLength : defaults.maxLength,

            maxHashtags: config && config.maxHashtags ?
                config.maxHashtags : defaults.maxHashtags,

            enabled: config ? config.enabled : true,
        };

        const errors = [];
        const content = variant.content || "";

        if (!rules.enabled) {
            errors.push({
                field: "platform",
                message: `${platform} publishing is disabled`,
            });
        }

        if (!content.trim()) {
            errors.push({
                field: "content",
                message: "Content cannot be empty",
            });
        }

        const characterCount = Array.from(content).length;

        if (characterCount > rules.maxLength) {
            errors.push({
                field: "content",
                message: `Content exceeds the ${rules.maxLength} character limit`,
                actual: characterCount,
                maximum: rules.maxLength,
            });
        }

        const hashtags =
            content.match(/(^|\s)#[\p{L}\p{N}_]+/gu) || [];

        if (hashtags.length > rules.maxHashtags) {
            errors.push({
                field: "hashtags",
                message: `Maximum ${rules.maxHashtags} hashtags allowed`,
                actual: hashtags.length,
                maximum: rules.maxHashtags,
            });
        }

        const isValid = errors.length === 0;

        const updatedVariant = await prisma.variant.update({
            where: { id },
            data: {
                validationErrors: errors,
            },
        });

        return res.status(200).json({
            success: true,
            message: isValid ?
                "Platform validation passed" : "Platform validation failed",
            isValid,
            platform,
            rules,
            characterCount,
            hashtagCount: hashtags.length,
            errors,
            data: updatedVariant,
        });
    } catch (error) {
        console.error("Validate variant error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to validate variant",
        });
    }
};

// APPROVE VARIANT
export const approveVariant = async(req, res) => {
    try {
        const { id } = req.params;

        const variant = await prisma.variant.findUnique({
            where: { id },
        });

        if (!variant) {
            return res.status(404).json({
                success: false,
                message: "Variant not found",
            });
        }

        if (variant.status !== "DRAFT") {
            return res.status(400).json({
                success: false,
                message: `Cannot approve variant with status ${variant.status}`,
            });
        }

        // Require successful validation first
        if (variant.validationErrors === null) {
            return res.status(400).json({
                success: false,
                message: "Please validate the variant before approval",
            });
        }

        if (!Array.isArray(variant.validationErrors) ||
            variant.validationErrors.length > 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Cannot approve an invalid variant",
                errors: variant.validationErrors,
            });
        }

        const result = await prisma.variant.updateMany({
            where: {
                id,
                status: "DRAFT",
            },
            data: {
                status: "APPROVED",
            },
        });

        if (result.count === 0) {
            return res.status(409).json({
                success: false,
                message: "Variant status was changed by another request",
            });
        }

        const updatedVariant = await prisma.variant.findUnique({
            where: { id },
        });

        return res.status(200).json({
            success: true,
            message: "Variant approved successfully",
            data: updatedVariant,
        });
    } catch (error) {
        console.error("Approve variant error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to approve variant",
        });
    }
};

// REJECT VARIANT
export const rejectVariant = async(req, res) => {
    try {
        const { id } = req.params;

        const variant = await prisma.variant.findUnique({
            where: { id },
        });

        if (!variant) {
            return res.status(404).json({
                success: false,
                message: "Variant not found",
            });
        }

        if (variant.status !== "DRAFT") {
            return res.status(400).json({
                success: false,
                message: `Cannot reject variant with status ${variant.status}`,
            });
        }

        const result = await prisma.variant.updateMany({
            where: {
                id,
                status: "DRAFT",
            },
            data: {
                status: "REJECTED",
            },
        });

        if (result.count === 0) {
            return res.status(409).json({
                success: false,
                message: "Variant status was changed by another request",
            });
        }

        const updatedVariant = await prisma.variant.findUnique({
            where: { id },
        });

        return res.status(200).json({
            success: true,
            message: "Variant rejected successfully",
            data: updatedVariant,
        });
    } catch (error) {
        console.error("Reject variant error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to reject variant",
        });
    }
};