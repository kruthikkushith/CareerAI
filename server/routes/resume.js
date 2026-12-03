
import express from "express";
import multer from "multer";
import pdfParse from "pdf-parse/lib/pdf-parse.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import {
  extractSkills,
  compareSkills
} from "../utils/resumeAnalyzer.js";
const router = express.Router();

// Store uploaded PDF temporarily in memory
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

// Upload resume, extract PDF text and identify skills
router.post(
  "/upload",
  protect,
  authorize("CANDIDATE"),
  upload.single("resume"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please upload a resume PDF file.",
        });
      }

      // Verify that the uploaded file is actually a PDF
      const fileSignature = req.file.buffer.subarray(0, 5).toString();

      if (fileSignature !== "%PDF-") {
        return res.status(400).json({
          success: false,
          message: "Invalid PDF file. Please upload a valid resume PDF.",
        });
      }

      // Extract text from PDF
      const pdfData = await pdfParse(req.file.buffer);
      const extractedText = pdfData.text.trim();

      if (!extractedText) {
        return res.status(400).json({
          success: false,
          message:
            "No readable text found. This PDF may be scanned or image-based.",
        });
      }

      // Identify technical skills from extracted text
      const detectedSkills = extractSkills(extractedText);
      // Save detected resume skills in the candidate's MongoDB profile
      req.user.profile.resumeSkills = detectedSkills;
      await req.user.save();
      // Get candidate skills saved in MongoDB profile
const profileSkills = req.user.profile?.skills || [];

// Compare resume skills with profile skills
const skillAnalysis = compareSkills(
  detectedSkills,
  profileSkills
);

      return res.status(200).json({
        success: true,
        message: "Resume uploaded and analyzed successfully.",
        resume: {
          fileName: req.file.originalname,
          pageCount: pdfData.numpages,
          extractedText,
          detectedSkills,
          skillAnalysis,
        },
      });
    } catch (error) {
      console.error("Resume upload error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to process resume. Please try another PDF.",
      });
    }
  }
);

export default router;
