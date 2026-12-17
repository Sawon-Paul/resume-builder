import { pdf } from '@react-pdf/renderer'
import type { Resume } from '../model'
import { ResumeDocument } from './Document'

// The layout engine is not safe to run twice at once, so renders queue.
let chain: Promise<unknown> = Promise.resolve()
export function renderPdf(resume: Resume): Promise<Blob> {
  const job = chain.then(() => pdf(<ResumeDocument resume={resume} />).toBlob())
  chain = job.catch(() => {})
  return job
}
