import {
    describe,
    it,
    expect,
    vi,
    afterAll,
} from "vitest";

import prisma from "../src/config/database.js";
import { publishQueue } from "../src/jobs/publishQueue.js";
import redisConnection from "../src/config/redis.js";
import { QueueEvents } from "bullmq";
import { randomUUID } from "node:crypto";

// Mock Discord so tests never send real messages.
vi.mock("../src/adapters/discordAdapter.js", () => ({
    publishToDiscord: vi.fn(),
}));
import { publishToDiscord } from "../src/adapters/discordAdapter.js";
import publishWorker from "../src/jobs/publishWorker.js";

const createdPostIds = [];
const createdJobIds = [];

const queueEvents = new QueueEvents("social-publishing", {
    connection: redisConnection,
});

const createTestSchedule = async() => {
    const post = await prisma.post.create({
        data: {
            title: "Worker Integration Test",
            originalContent: "Testing publishing worker reliability and automatic retry handling.",
        },
    });

    createdPostIds.push(post.id);

    const variant = await prisma.variant.create({
        data: {
            postId: post.id,
            platform: "discord",
            content: "Testing mocked Discord publishing.",
            status: "APPROVED",
            validationErrors: [],
        },
    });

    const schedule = await prisma.scheduleSlot.create({
        data: {
            variantId: variant.id,
            scheduledAt: new Date(Date.now() + 60 * 60 * 1000),
            status: "PENDING",
            idempotencyKey: randomUUID(),
        },
    });

    return schedule;
};

const addTestJob = async(schedule, jobId) => {
    const job = await publishQueue.add(
        "publish-variant", {
            scheduleSlotId: schedule.id,
            variantId: schedule.variantId,
        }, {
            jobId,
            attempts: 3,
            backoff: {
                type: "fixed",
                delay: 100,
            },
            removeOnComplete: false,
            removeOnFail: false,
        }
    );

    createdJobIds.push(job.id);

    return job;
};

describe("Publishing Worker", () => {
    it("should publish successfully and mark the schedule completed", async() => {
        const schedule = await createTestSchedule();

        publishToDiscord.mockResolvedValueOnce({
            platformPostId: "mock-discord-123",
            response: {
                status: 204,
                platform: "discord",
            },
        });

        const job = await addTestJob(
            schedule,
            "worker-success-" + randomUUID()
        );

        const result = await job.waitUntilFinished(queueEvents, 15000);

        expect(result.platformPostId).toBe("mock-discord-123");

        const updatedSchedule = await prisma.scheduleSlot.findUnique({
            where: { id: schedule.id },
        });

        expect(updatedSchedule.status).toBe("COMPLETED");

        const attempts = await prisma.publishAttempt.findMany({
            where: { scheduleSlotId: schedule.id },
        });

        expect(attempts.length).toBe(1);
        expect(attempts[0].status).toBe("SUCCESS");
        expect(publishToDiscord).toHaveBeenCalledTimes(1);
    });

    it("should retry after a temporary failure and then succeed", async() => {
        const schedule = await createTestSchedule();

        publishToDiscord.mockReset();

        publishToDiscord
            .mockRejectedValueOnce(
                new Error("Simulated temporary Discord failure")
            )
            .mockResolvedValue({
                platformPostId: "mock-discord-retry-123",
                response: {
                    status: 204,
                    platform: "discord",
                },
            });

        const job = await addTestJob(
            schedule,
            "worker-retry-" + randomUUID()
        );

        const result = await job.waitUntilFinished(queueEvents, 15000);

        expect(result.platformPostId).toBe("mock-discord-retry-123");

        const attempts = await prisma.publishAttempt.findMany({
            where: {
                scheduleSlotId: schedule.id,
            },
            orderBy: {
                attemptNumber: "asc",
            },
        });

        expect(attempts.length).toBe(2);
        expect(attempts[0].status).toBe("FAILED");
        expect(attempts[1].status).toBe("SUCCESS");

        expect(attempts[0].attemptNumber).toBe(1);
        expect(attempts[1].attemptNumber).toBe(2);

        const updatedSchedule = await prisma.scheduleSlot.findUnique({
            where: { id: schedule.id },
        });

        expect(updatedSchedule.status).toBe("COMPLETED");
        expect(publishToDiscord).toHaveBeenCalledTimes(2);
    });

    it("should not publish a schedule that already has a successful attempt", async() => {
        const schedule = await createTestSchedule();

        await prisma.publishAttempt.create({
            data: {
                scheduleSlotId: schedule.id,
                attemptNumber: 1,
                status: "SUCCESS",
                platformPostId: "already-published",
                response: {
                    status: 204,
                    platform: "discord",
                },
            },
        });

        publishToDiscord.mockClear();

        const job = await addTestJob(
            schedule,
            "worker-duplicate-" + randomUUID()
        );

        const result = await job.waitUntilFinished(queueEvents, 15000);

        expect(result.message).toBe("Already published");
        expect(publishToDiscord).not.toHaveBeenCalled();
    });
});

afterAll(async() => {
    for (const jobId of createdJobIds) {
        const job = await publishQueue.getJob(jobId);

        if (job) {
            const state = await job.getState();

            if (state !== "active") {
                await job.remove();
            }
        }
    }

    if (createdPostIds.length > 0) {
        await prisma.post.deleteMany({
            where: {
                id: { in: createdPostIds,
                },
            },
        });
    }

    await publishWorker.close();
    await queueEvents.close();
    await publishQueue.close();
    await redisConnection.quit();
    await prisma.$disconnect();
});