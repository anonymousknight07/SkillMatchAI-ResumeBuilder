import mongoose from "mongoose";
import { themeColors } from "../utils";

const resumeSchema = new mongoose.Schema({
  resumeId: { type: String, required: true, unique: true },
  userId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  updatedAt: { type: Date, default: Date.now },
  firstName: { type: String },
  lastName: { type: String },
  jobTitle: { type: String },
  address: { type: String },
  phone: { type: String },
  email: { type: String },
  summary: { type: String },
  profilePhoto: { type: String },
  photoPosition: { type: String, enum: ['left', 'right', 'center'], default: 'right' },
  experience: [{ type: mongoose.Schema.Types.ObjectId, ref: "Experience" }],
  education: [{ type: mongoose.Schema.Types.ObjectId, ref: "Education" }],
  skills: [{ type: mongoose.Schema.Types.ObjectId, ref: "Skill" }],
  customSections: [{ type: mongoose.Schema.Types.ObjectId, ref: "CustomSection" }],
  socialProfiles: [{ type: mongoose.Schema.Types.ObjectId, ref: "SocialProfile" }],
  themeColor: { type: String, default: themeColors[0] },
  template: {
    type: String,
    enum: ["classic", "modern", "minimal", "executive"],
    default: "classic",
  },
  fontFamily: {
    type: String,
    enum: ["sans", "serif", "mono"],
    default: "sans",
  },
  /** Section ids in display order, and ids left out of the finished resume. */
  sectionOrder: { type: [String], default: undefined },
  hiddenSections: { type: [String], default: undefined },
  /** "visual" = form editor + HTML templates, "latex" = code editor + PDF. */
  kind: { type: String, enum: ["visual", "latex"], default: "visual" },
  latexSource: { type: String },
  latexTemplate: { type: String },
  /** Last job description pasted into Career Studio — remembered per resume. */
  targetJobDescription: { type: String },
});

const Resume = mongoose.models.Resume || mongoose.model("Resume", resumeSchema);

export default Resume;
