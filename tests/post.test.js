import { describe, it, expect, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app.js";
import prisma from "../src/config/database.js";

const createdPostIds = [];

describe("Post API", () => {
    it("should create a post with valid data", async() => {
        const response = await request(app)
            .post("/api/posts")
            .send({
                title: "Automated API Test",
                originalContent: "This post is created to test the Social Media Studio API automatically."
            });

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe("Post created successfully");
        expect(response.body.data.title).toBe("Automated API Test");

        createdPostIds.push(response.body.data.id);
    });

    it("should reject invalid post data", async() => {
        const response = await request(app)
            .post("/api/posts")
            .send({
                title: "AB",
                originalContent: "Too short"
            });

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors).toBeDefined();
    });

    it("should return the created post in the posts list", async() => {
        const response = await request(app).get("/api/posts");

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toBeInstanceOf(Array);

        const foundPost = response.body.data.find(
            (post) => createdPostIds.includes(post.id)
        );

        expect(foundPost).toBeDefined();
    });
});

afterAll(async() => {
    if (createdPostIds.length > 0) {
        await prisma.post.deleteMany({
            where: {
                id: { in: createdPostIds
                }
            }
        });
    }
});