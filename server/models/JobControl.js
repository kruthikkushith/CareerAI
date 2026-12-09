
import mongoose from "mongoose";

const jobControlSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    type: {
      type: String,
      required: true,
      enum: ["JOB", "SOURCE"],
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    company: {
      type: String,
      default: "",
    },
    platform: {
      type: String,
      default: "",
    },
    title: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

const JobControl = mongoose.model("JobControl", jobControlSchema);

export default JobControl;
