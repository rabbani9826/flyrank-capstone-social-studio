import { Queue } from "bullmq";
import redisConnection from "../config/redis.js";

export const publishQueue = new Queue("social-publishing", {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 5000,
        },
        removeOnComplete: false,
        removeOnFail: false,
    },
});