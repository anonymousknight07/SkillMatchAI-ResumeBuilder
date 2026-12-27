import mongoose from "mongoose";
import { APPLICATION_STATUSES } from "../applications";

const applicationSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  company: { type: String, required: true },
  role: { type: String, required: true },
  status: { type: String, enum: APPLICATION_STATUSES, default: "saved" },
  url: { type: String, default: "" },
  location: { type: String, default: "" },
  salary: { type: String, default: "" },
  notes: { type: String, default: "" },
  jobDescription: { type: String, default: "" },
  /** resumeId of the resume used for this job. */
  resumeId: { type: String, default: "" },
  matchScore: { type: Number, default: null },
  appliedAt: { type: String, default: "" },
  followUpAt: { type: String, default: "" },
  /** Position inside its column; fractional so moving one card updates one row. */
  order: { type: Number, default: 0 },
  history: [{ _id: false, status: String, at: Date }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

const Application =
  mongoose.models.Application || mongoose.model("Application", applicationSchema);

export default Application;
