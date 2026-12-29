import "dotenv/config";
import prisma from "../src/config/database.js";
import { publishQueue } from "../src/jobs/publishQueue.js";

const scheduleIds = [
    "75bf2713-7e1e-485e-a702-5aea0379819a",
    "a2c4d43b-6b17-41e4-acca-0d26febf02e4",
];

async function cleanup() {
    try {
        for (const id of scheduleIds) {
            const schedule = await prisma.scheduleSlot.findUnique({
                where: { id },
                include: {
                    variant: true,
                    attempts: true,
                },
            });

            if (!schedule) {
                console.log("Schedule not found:", id);
                continue;
            }

            if (schedule.variant.platform.toLowerCase() === "discord") {
                console.log("Skipping Discord schedule:", id);
                continue;
            }

            if (schedule.status !== "PENDING") {
                console.log("Skipping non-pending schedule:", id);
                continue;
            }

            if (schedule.attempts.length > 0) {
                console.log("Skipping schedule with attempts:", id);
                continue;
            }

            const job = await publishQueue.getJob(id);

            if (job) {
                const state = await job.getState();

                if (
                    state === "active" ||
                    state === "completed" ||
                    state === "failed"
                ) {
                    console.log("Skipping job in state:", state, id);
                    continue;
                }

                await job.remove();
            }

            await prisma.scheduleSlot.delete({
                where: { id },
            });

            console.log("Removed unsupported schedule:", id);
        }
    } catch (error) {
        console.error("Cleanup failed:", error.message);
    } finally {
        await publishQueue.close();
        await prisma.$disconnect();
    }
}

cleanup();