'use client'

import { useEffect, useRef, useState } from 'react'
import { ANALYZING_LABEL, REDUCED_MOTION_QUERY } from './_lib/loading'
import { usePRReport } from './_lib/use-pr-report'
import { HowItWorks } from './landing/HowItWorks'
import { Machines } from './landing/Machines'
import { SampleCarousel } from './landing/SampleCarousel'
import { WhyPRIntelligence } from './landing/WhyPRIntelligence'
import { PRForm } from './PRForm'
import { PRLine } from './PRLine'
import { PRResults } from './PRResults'

/** The line's scroll-margin-top: the sticky header (64 px) and a 16 px gap. */
const LINE_TARGET_TOP = 80
/** Below this share of the screen, too little of the loading skeleton shows under the line. */
const LINE_MAX_TOP_SHARE = 0.4

/** Scrolls the PR line to just below the header (D13), unless it is near there already. */
function scrollToLine(line: HTMLElement) {
  const { top } = line.getBoundingClientRect()
  if (top >= LINE_TARGET_TOP && top <= window.innerHeight * LINE_MAX_TOP_SHARE) return

  const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY).matches
  line.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' })
}

export function PRAnalyzer() {
  const [url, setUrl] = useState('')
  const [submittedUrl, setSubmittedUrl] = useState('')
  // After "Analyze another PR": the form is back while the last results stay below.
  const [editing, setEditing] = useState(false)
  const lineRef = useRef<HTMLDivElement>(null)
  const { report, loading, paused, error, analyze } = usePRReport()

  // The input shows before the first submit, after an error, and after "Analyze another PR".
  const showForm = editing || (!loading && !report)

  // Focus stays where it is; the status line below announces the analysis.
  useEffect(() => {
    if (loading && lineRef.current) scrollToLine(lineRef.current)
  }, [loading])

  const handleAnalyze = (prUrl: string) => {
    setSubmittedUrl(prUrl)
    setEditing(false)
    analyze(prUrl)
  }

  const handleAnalyzeAnother = () => {
    setUrl('')
    setEditing(true)
  }

  return (
    <>
      <div className="mx-auto mt-6 max-w-3xl min-[641px]:mt-12">
        {showForm ? (
          <PRForm
            url={url}
            setUrl={setUrl}
            loading={loading}
            paused={paused}
            error={error}
            onAnalyze={handleAnalyze}
            focusOnMount={editing || error !== null}
          />
        ) : (
          <PRLine
            ref={lineRef}
            url={submittedUrl}
            complete={!loading && report !== null}
            onAnalyzeAnother={handleAnalyzeAnother}
          />
        )}
      </div>
      {/* Always on the page: a status added together with its text often isn't announced. */}
      <p role="status" className="sr-only">
        {loading ? ANALYZING_LABEL : ''}
      </p>
      <PRResults report={report} loading={loading} />
      {!loading && !report && (
        <>
          <Machines />
          {/* D31: between the machines and the samples; "How it works" stays last. */}
          <WhyPRIntelligence />
          <SampleCarousel />
          <HowItWorks />
        </>
      )}
    </>
  )
}
