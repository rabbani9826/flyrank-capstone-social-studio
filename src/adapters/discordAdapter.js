let simulatedFailureUsed = false;
export const publishToDiscord = async(content) => {
    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
    if (
        process.env.DISCORD_TEST_FAIL_FIRST_ATTEMPT === "true" &&
        !simulatedFailureUsed
    ) {
        simulatedFailureUsed = true;
        throw new Error("Simulated Discord failure for retry testing");
    }

    if (!webhookUrl) {
        throw new Error("Discord webhook URL is missing");
    }

    const response = await fetch(webhookUrl, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            content: content
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error("Discord publishing failed: " + errorText);
    }

    return {
        platformPostId: null,
        response: {
            status: response.status,
            platform: "discord"
        }
    };
};