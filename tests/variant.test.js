import {
    describe,
    it,
    expect,
    beforeAll,
    afterAll
} from "vitest";

import request from "supertest";
import app from "../src/app.js";
import prisma from "../src/config/database.js";

let postId;
let validVariantId;
let invalidVariantId;
let unvalidatedVariantId;
let rejectedVariantId;

describe("Social Media Variant API", () => {

    beforeAll(async() => {
        const post = await prisma.post.create({
            data: {
                title: "Variant Testing Post",
                originalContent: "This post is created for automated variant testing."
            }
        });

        postId = post.id;

        const validVariant = await prisma.variant.create({
            data: {
                postId,
                platform: "discord",
                content: "This is a valid Discord post.",
                status: "DRAFT"
            }
        });

        validVariantId = validVariant.id;

        const invalidVariant = await prisma.variant.create({
            data: {
                postId,
                platform: "discord",
                content: "A".repeat(2100),
                status: "DRAFT"
            }
        });

        invalidVariantId = invalidVariant.id;

        const unvalidatedVariant = await prisma.variant.create({
            data: {
                postId,
                platform: "discord",
                content: "This variant has not been validated.",
                status: "DRAFT"
            }
        });

        unvalidatedVariantId = unvalidatedVariant.id;

        const rejectedVariant = await prisma.variant.create({
            data: {
                postId,
                platform: "discord",
                content: "This variant will be rejected.",
                status: "DRAFT"
            }
        });

        rejectedVariantId = rejectedVariant.id;
    });

    it("should validate a valid Discord variant", async() => {
        const response = await request(app)
            .patch(`/api/posts/variants/${validVariantId}/validate`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.isValid).toBe(true);
        expect(response.body.errors).toHaveLength(0);
    });

    it("should reject content exceeding the platform limit", async() => {
        const response = await request(app)
            .patch(`/api/posts/variants/${invalidVariantId}/validate`);

        expect(response.status).toBe(200);
        expect(response.body.isValid).toBe(false);
        expect(response.body.errors.length).toBeGreaterThan(0);
    });

    it("should prevent approval before validation", async() => {
        const response = await request(app)
            .patch(`/api/posts/variants/${unvalidatedVariantId}/approve`);

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
    });

    it("should approve a successfully validated variant", async() => {
        const response = await request(app)
            .patch(`/api/posts/variants/${validVariantId}/approve`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.status).toBe("APPROVED");
    });

    it("should reject a draft variant", async() => {
        const response = await request(app)
            .patch(`/api/posts/variants/${rejectedVariantId}/reject`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data.status).toBe("REJECTED");
    });

});

afterAll(async() => {
    if (postId) {
        await prisma.post.delete({
            where: { id: postId }
        });
    }
});