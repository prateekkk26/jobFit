"use client";

import { useState } from "react";
import JobDescriptionExtract from "@/components/JobDescriptionExtract";
import MatchScoreDebug from "@/components/MatchScoreDebug";
import ResumeUpload from "@/components/ResumeUpload";

export default function DebugWorkspace() {
  const [resumeStructured, setResumeStructured] = useState<unknown>(null);
  const [jdStructured, setJdStructured] = useState<unknown>(null);

  return (
    <>
      <div className="card-elevated p-6 sm:p-8">
        <div className="mb-6 border-b border-border pb-6">
          <h2 className="text-lg font-semibold text-foreground">
            Upload your resume
          </h2>
          <p className="mt-1 text-sm text-muted">
            Drop a PDF below to extract and preview your resume text.
          </p>
        </div>
        <ResumeUpload onStructuredDataChange={setResumeStructured} />
      </div>

      <div className="card-elevated mt-8 p-6 sm:p-8">
        <div className="mb-6 border-b border-border pb-6">
          <h2 className="text-lg font-semibold text-foreground">
            Job description (debug)
          </h2>
          <p className="mt-1 text-sm text-muted">
            Paste a job description to test structured extraction.
          </p>
        </div>
        <JobDescriptionExtract onStructuredDataChange={setJdStructured} />
      </div>

      <div className="card-elevated mt-8 p-6 sm:p-8">
        <div className="mb-6 border-b border-border pb-6">
          <h2 className="text-lg font-semibold text-foreground">
            Match score (debug)
          </h2>
          <p className="mt-1 text-sm text-muted">
            Compare the most recently extracted resume and job description.
          </p>
        </div>
        <MatchScoreDebug resume={resumeStructured} jd={jdStructured} />
      </div>
    </>
  );
}
