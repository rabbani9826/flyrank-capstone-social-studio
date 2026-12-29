import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import prisma from "../src/config/database.js";
import { publishQueue } from "../src/jobs/publishQueue.js";

const createdPostIds = [];
const createdJobIds = [];

let approvedVariantId;
let draftVariantId;
let scheduleId;

const futureDate = (hours) => {
    return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
};

describe("Schedule API", () => {
    // Create test post and variants
    it("should create test data", async() => {
        const post = await prisma.post.create({
            data: {
                title: "Scheduling Test Post",
                originalContent: "This post is created to test scheduling functionality in Social Media Studio.",
            },
        });

        createdPostIds.push(post.id);

        const approvedVariant = await prisma.variant.create({
            data: {
                postId: post.id,
                platform: "discord",
                content: "Approved content for scheduling test.",
                status: "APPROVED",
                validationErrors: [],
            },
        });

        approvedVariantId = approvedVariant.id;

        const draftVariant = await prisma.variant.create({
            data: {
                postId: post.id,
                platform: "discord",
                content: "Draft content for scheduling test.",
                status: "DRAFT",
            },
        });

        draftVariantId = draftVariant.id;
    });

    // Approved variant can be scheduled
    it("should schedule an approved variant", async() => {
        const response = await request(app)
            .post(`/api/posts/variants/${approvedVariantId}/schedule`)
            .send({
                scheduledAt: futureDate(48),
            });

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe("Variant scheduled successfully");
        expect(response.body.data.status).toBe("PENDING");

        scheduleId = response.body.data.id;
        createdJobIds.push(scheduleId);
    });

    // Draft variant cannot be scheduled
    it("should reject scheduling a draft variant", async() => {
        const response = await request(app)
            .post(`/api/posts/variants/${draftVariantId}/schedule`)
            .send({
                scheduledAt: futureDate(72),
            });

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            "Only approved variants can be scheduled"
        );
    });

    // Past dates cannot be scheduled
    it("should reject a past scheduled date", async() => {
        const pastDate = new Date(Date.now() - 60 * 60 * 1000).toISOString();

        const response = await request(app)
            .post(`/api/posts/variants/${approvedVariantId}/schedule`)
            .send({
                scheduledAt: pastDate,
            });

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
    });

    // Duplicate schedules must not be created
    it("should prevent duplicate schedules", async() => {
        const existingSchedule = await prisma.scheduleSlot.findUnique({
            where: { id: scheduleId },
        });

        const response = await request(app)
            .post(`/api/posts/variants/${approvedVariantId}/schedule`)
            .send({
                scheduledAt: existingSchedule.scheduledAt.toISOString(),
            });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe(
            "This variant is already scheduled"
        );
        expect(response.body.data.id).toBe(scheduleId);
    });

    // Existing pending schedule can be rescheduled
    it("should reschedule a pending schedule", async() => {
        const response = await request(app)
            .patch(`/api/posts/schedules/${scheduleId}/reschedule`)
            .send({
                scheduledAt: futureDate(96),
            });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe(
            "Schedule updated and re-added to publishing queue"
        );
        expect(response.body.data.id).toBe(scheduleId);
        expect(response.body.data.status).toBe("PENDING");
    });
});

afterAll(async() => {
    // Remove BullMQ jobs created by these tests
    for (const jobId of createdJobIds) {
        const job = await publishQueue.getJob(jobId);

        if (job) {
            const state = await job.getState();

            if (state !== "active") {
                await job.remove();
            }
        }
    }

    // Delete test posts and related database records
    if (createdPostIds.length > 0) {
        await prisma.post.deleteMany({
            where: {
                id: { in: createdPostIds,
                },
            },
        });
    }
});