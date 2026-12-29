import { Worker } from "bullmq";
import redisConnection from "../config/redis.js";
import prisma from "../config/database.js";
import { publishToDiscord } from "../adapters/discordAdapter.js";

const publishWorker = new Worker(
    "social-publishing",
    async(job) => {
        const scheduleSlotId = job.data.scheduleSlotId;

        const schedule = await prisma.scheduleSlot.findUnique({
            where: { id: scheduleSlotId },
            include: {
                variant: true
            }
        });

        if (!schedule) {
            throw new Error("Schedule not found");
        }

        // Do not publish the same completed schedule again.
        const successfulAttempt = await prisma.publishAttempt.findFirst({
            where: {
                scheduleSlotId: scheduleSlotId,
                status: "SUCCESS"
            }
        });

        if (successfulAttempt) {
            return { message: "Already published" };
        }

        if (schedule.variant.status !== "APPROVED") {
            throw new Error("Variant must be approved before publishing");
        }

        await prisma.scheduleSlot.update({
            where: { id: scheduleSlotId },
            data: { status: "PROCESSING" }
        });

        const attemptNumber = job.attemptsMade + 1;

        try {
            let result;

            if (schedule.variant.platform.toLowerCase() === "discord") {
                result = await publishToDiscord(schedule.variant.content);
                console.log("WORKER RECEIVED RESULT:", JSON.stringify(result));
            } else {
                throw new Error(
                    "Unsupported publishing platform: " + schedule.variant.platform
                );
            }

            await prisma.publishAttempt.create({
                data: {
                    scheduleSlotId: scheduleSlotId,
                    attemptNumber: attemptNumber,
                    status: "SUCCESS",
                    platformPostId: result.platformPostId,
                    response: result.response
                }
            });

            await prisma.scheduleSlot.update({
                where: { id: scheduleSlotId },
                data: { status: "COMPLETED" }
            });

            console.log("Published successfully to Discord:", scheduleSlotId);

            console.log("Discord adapter result:", result);
            return result;
        } catch (error) {
            const maxAttempts = job.opts.attempts || 1;
            const isFinalAttempt = attemptNumber >= maxAttempts;

            await prisma.publishAttempt.create({
                data: {
                    scheduleSlotId: scheduleSlotId,
                    attemptNumber: attemptNumber,
                    status: "FAILED",
                    errorMessage: error.message
                }
            });

            await prisma.scheduleSlot.update({
                where: { id: scheduleSlotId },
                data: {
                    status: isFinalAttempt ? "FAILED" : "PENDING"
                }
            });

            console.error("Publishing attempt failed:", error.message);

            throw error;
        }
    }, {
        connection: redisConnection,
        concurrency: 5
    }
);

publishWorker.on("completed", (job) => {
    console.log("Publishing job completed:", job.id);
});

publishWorker.on("failed", (job, error) => {
    console.error("Publishing job failed:", job ? job.id : "unknown", error.message);
});

export default publishWorker;