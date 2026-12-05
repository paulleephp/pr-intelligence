"use client";

import { useState } from "react";
import { ANALYZING_LABEL } from "./_lib/loading";
import { usePRReport } from "./_lib/use-pr-report";
import { HowItWorks } from "./landing/HowItWorks";
import { Machines } from "./landing/Machines";
import { SampleCarousel } from "./landing/SampleCarousel";
import { PRForm } from "./PRForm";
import { PRResults } from "./PRResults";

export function PRAnalyzer() {
  const [url, setUrl] = useState("");
  const { report, loading, paused, error, analyze } = usePRReport();

  return (
    <>
      <div className="mx-auto mt-6 max-w-3xl min-[641px]:mt-12">
        <PRForm
          url={url}
          setUrl={setUrl}
          loading={loading}
          paused={paused}
          error={error}
          onAnalyze={analyze}
        />
      </div>
      {/* Always on the page: a status added together with its text often isn't announced. */}
      <p role="status" className="sr-only">
        {loading ? ANALYZING_LABEL : ""}
      </p>
      <PRResults report={report} loading={loading} />
      {!loading && !report && (
        <>
          <Machines />
          <SampleCarousel />
          <HowItWorks />
        </>
      )}
    </>
  );
}
