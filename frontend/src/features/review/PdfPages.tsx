import { Document, Page, pdfjs } from 'react-pdf'

/*
 * The only file that imports PDF.js: the plan viewer loads it on demand (decision 29), so a reviewer who never opens
 * the plan never downloads it. The worker is served by our own origin, as the content security policy requires.
 */
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

/** The largest picture of a page, in pixels across: enough to read a plan zoomed in, small enough for a phone. */
const MAX_PIXELS_ACROSS = 4096
const MAX_PIXEL_RATIO = 2

interface PdfPagesProps {
  file: Blob
  pageNumber: number
  /** The width of the page in CSS pixels. */
  width: number
  /** What a screen reader says of the picture of the page. */
  label: string
  onLoaded: (pages: number) => void
  onFailed: () => void
}

/** One page of the plan, drawn when it is shown: never the whole document at once. No text or link layer. */
export default function PdfPages({ file, pageNumber, width, label, onLoaded, onFailed }: PdfPagesProps) {
  const ratio = Math.max(
    1,
    Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO, MAX_PIXELS_ACROSS / width),
  )
  return (
    <Document
      file={file}
      loading={null}
      error={null}
      noData={null}
      onLoadSuccess={(pdf) => onLoaded(pdf.numPages)}
      onLoadError={onFailed}
      onSourceError={onFailed}
    >
      <Page
        pageNumber={pageNumber}
        width={width}
        devicePixelRatio={ratio}
        canvasRef={(canvas) => {
          // The plan is a picture: without a name, a screen reader finds nothing here.
          canvas?.setAttribute('role', 'img')
          canvas?.setAttribute('aria-label', label)
        }}
        renderTextLayer={false}
        renderAnnotationLayer={false}
        loading={null}
        error={null}
        onRenderError={onFailed}
        onGetTextError={onFailed}
      />
    </Document>
  )
}
