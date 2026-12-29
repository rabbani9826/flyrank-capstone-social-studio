import dotenv from "dotenv";
dotenv.config();

import app from "./app.js";
import "./jobs/publishWorker.js";

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Social Media Studio running on port ${PORT}`);
});