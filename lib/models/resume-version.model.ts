import mongoose from "mongoose";

const resumeVersionSchema = new mongoose.Schema({
  resumeId: { type: String, required: true },
  userId: { type: String, required: true },
  label: { type: String, default: "" },
  /** auto = taken while editing, manual = named by the user, restore = safety copy before a restore. */
  kind: { type: String, enum: ["auto", "manual", "restore"], default: "auto" },
  data: { type: mongoose.Schema.Types.Mixed, required: true },
  createdAt: { type: Date, default: Date.now },
});
resumeVersionSchema.index({ resumeId: 1, createdAt: -1 });

const ResumeVersion =
  mongoose.models.ResumeVersion || mongoose.model("ResumeVersion", resumeVersionSchema);

export default ResumeVersion;
