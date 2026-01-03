// model/Quiz.js
import mongoose from "mongoose";

const QuizSchema = new mongoose.Schema({
  questions: [
    {
      question: String,
      options: [String],
      answer: String,
    }
  ],
  practicalWork: {
    title: String,
    description: String,
    starterCode: String,
    language: String
  },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Quiz", QuizSchema);