import express from "express";
import mongoose from "mongoose";
import cors from "cors"
import dotenv from "dotenv"
dotenv.config()
import quizRoutes from "./routes/quizRoutes.js"
const app = express();


app.use(cors())

app.use(express.json());

mongoose.connect(process.env.MONGO_URI||"mongodb://localhost:27017/ai_quiz")
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.error(err));

app.use("/api/quizzes", quizRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`Server running on port ${PORT}`)
);
