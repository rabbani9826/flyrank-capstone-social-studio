import prisma from "../config/database.js";
import { z } from "zod";
import { generateSocialContent } from "../services/aiService.js";

const postSchema = z.object({
    title: z.string().min(3).max(200),
    originalContent: z.string().min(20),
    sourceUrl: z.string().url().optional(),
});

// CREATE POST
export const createPost = async(req, res) => {
    try {
        const validated = postSchema.parse(req.body);

        const post = await prisma.post.create({
            data: validated,
        });

        return res.status(201).json({
            success: true,
            message: "Post created successfully",
            data: post,
        });
    } catch (error) {
        if (error.name === "ZodError") {
            return res.status(400).json({
                success: false,
                errors: error.issues,
            });
        }

        console.error("Create post error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create post",
        });
    }
};

// GET ALL POSTS
export const getPosts = async(req, res) => {
    try {
        const posts = await prisma.post.findMany({
            include: {
                variants: true,
            },
            orderBy: {
                createdAt: "desc",
            },
        });

        return res.status(200).json({
            success: true,
            count: posts.length,
            data: posts,
        });
    } catch (error) {
        console.error("Get posts error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch posts",
        });
    }
};

// GENERATE AI SOCIAL MEDIA VARIANTS
export const generatePostVariants = async(req, res) => {
    try {
        const id = String(req.params.id || "").trim();

        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Post ID is required",
            });
        }

        const post = await prisma.post.findUnique({
            where: {
                id: id,
            },
        });

        if (!post) {
            return res.status(404).json({
                success: false,
                message: "Post not found",
            });
        }

        const generated = await generateSocialContent(
            post.originalContent
        );

        if (!generated || typeof generated !== "object") {
            throw new Error("Invalid AI response");
        }

        const platforms = ["discord", "x", "linkedin"];

        for (const platform of platforms) {
            if (
                typeof generated[platform] !== "string" ||
                !generated[platform].trim()
            ) {
                throw new Error("Invalid AI response for " + platform);
            }
        }

        const result = await prisma.$transaction(
            platforms.map((platform) =>
                prisma.variant.create({
                    data: {
                        postId: post.id,
                        platform: platform,
                        content: generated[platform],
                        status: "DRAFT",
                    },
                })
            )
        );

        return res.status(201).json({
            success: true,
            message: "AI social media variants generated successfully",
            count: result.length,
            data: result,
        });
    } catch (error) {
        console.error("Generate variants error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to generate social media content",
            error: error.message,
        });
    }
};