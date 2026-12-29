import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("Social Media Studio API", () => {
    it("should return API information", async() => {
        const response = await request(app).get("/");

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe("Social Media Studio API");
    });

    it("should return a healthy database status", async() => {
        const response = await request(app).get("/health");

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.status).toBe("healthy");
        expect(response.body.database).toBe("connected");
    });
});