import prisma from "../config/database.js";
import { publishQueue } from "../jobs/publishQueue.js";

// Add a schedule to BullMQ
const enqueueSchedule = async(schedule) => {
    const delay = Math.max(
        0,
        new Date(schedule.scheduledAt).getTime() - Date.now()
    );

    return publishQueue.add(
        "publish-variant", {
            scheduleSlotId: schedule.id,
            variantId: schedule.variantId,
        }, {
            jobId: schedule.id,
            delay,
        }
    );
};

// SCHEDULE AN APPROVED VARIANT
export const scheduleVariant = async(req, res) => {
    try {
        const { id } = req.params;
        const { scheduledAt } = req.body;

        if (!scheduledAt) {
            return res.status(400).json({
                success: false,
                message: "scheduledAt is required",
            });
        }

        const scheduleDate = new Date(scheduledAt);

        if (
            Number.isNaN(scheduleDate.getTime()) ||
            scheduleDate <= new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid future scheduledAt date is required",
            });
        }

        const variant = await prisma.variant.findUnique({
            where: { id },
        });

        if (!variant) {
            return res.status(404).json({
                success: false,
                message: "Variant not found",
            });
        }

        if (variant.status !== "APPROVED") {
            return res.status(400).json({
                success: false,
                message: "Only approved variants can be scheduled",
            });
        }

        const existingSlot = await prisma.scheduleSlot.findUnique({
            where: {
                variantId_scheduledAt: {
                    variantId: id,
                    scheduledAt: scheduleDate,
                },
            },
            include: {
                variant: true,
            },
        });

        if (existingSlot) {
            await enqueueSchedule(existingSlot);

            return res.status(200).json({
                success: true,
                message: "This variant is already scheduled",
                data: existingSlot,
            });
        }

        const schedule = await prisma.scheduleSlot.create({
            data: {
                variantId: id,
                scheduledAt: scheduleDate,
                status: "PENDING",
                idempotencyKey: `${id}:${scheduleDate.toISOString()}`,
            },
            include: {
                variant: true,
            },
        });

        await enqueueSchedule(schedule);

        return res.status(201).json({
            success: true,
            message: "Variant scheduled successfully",
            data: schedule,
        });
    } catch (error) {
        console.error("Schedule variant error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to schedule variant",
            error: error.message,
        });
    }
};

// RESCHEDULE AN EXISTING PENDING JOB
export const rescheduleVariant = async(req, res) => {
    try {
        const { id } = req.params;
        const { scheduledAt } = req.body;

        if (!scheduledAt) {
            return res.status(400).json({
                success: false,
                message: "scheduledAt is required",
            });
        }

        const newDate = new Date(scheduledAt);

        if (
            Number.isNaN(newDate.getTime()) ||
            newDate <= new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid future scheduledAt date is required",
            });
        }

        const schedule = await prisma.scheduleSlot.findUnique({
            where: { id },
            include: { attempts: true },
        });

        if (!schedule) {
            return res.status(404).json({
                success: false,
                message: "Schedule not found",
            });
        }

        if (schedule.status !== "PENDING" || schedule.attempts.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Only pending schedules without attempts can be rescheduled",
            });
        }

        const duplicate = await prisma.scheduleSlot.findUnique({
            where: {
                variantId_scheduledAt: {
                    variantId: schedule.variantId,
                    scheduledAt: newDate,
                },
            },
        });

        if (duplicate && duplicate.id !== schedule.id) {
            return res.status(409).json({
                success: false,
                message: "Another schedule already exists for this time",
            });
        }

        const job = await publishQueue.getJob(schedule.id);

        if (job) {
            const state = await job.getState();

            if (state === "active" || state === "completed") {
                return res.status(409).json({
                    success: false,
                    message: "The publishing job has already started or completed",
                });
            }

            await job.remove();
        }

        const updatedSchedule = await prisma.scheduleSlot.update({
            where: { id },
            data: {
                scheduledAt: newDate,
                idempotencyKey: `${schedule.variantId}:${newDate.toISOString()}`,
                status: "PENDING",
            },
            include: {
                variant: true,
            },
        });

        await enqueueSchedule(updatedSchedule);

        return res.status(200).json({
            success: true,
            message: "Schedule updated and re-added to publishing queue",
            data: updatedSchedule,
        });
    } catch (error) {
        console.error("Reschedule error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to reschedule variant",
            error: error.message,
        });
    }
};

// GET ALL SCHEDULED POSTS
export const getSchedules = async(req, res) => {
    try {
        const schedules = await prisma.scheduleSlot.findMany({
            include: {
                variant: {
                    include: {
                        post: true,
                    },
                },
                attempts: true,
            },
            orderBy: {
                scheduledAt: "asc",
            },
        });

        return res.status(200).json({
            success: true,
            count: schedules.length,
            data: schedules,
        });
    } catch (error) {
        console.error("Get schedules error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch schedules",
        });
    }
};