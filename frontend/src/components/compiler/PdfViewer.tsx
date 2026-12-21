"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { Loading } from "@/components/ui/Loading";
import { Notice } from "@/components/ui/Notice";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

const PAGE_MARGIN = 32;

export default function PdfViewer({ pdf }: { pdf: Uint8Array<ArrayBuffer> }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number>();
  const [pageCount, setPageCount] = useState(0);
  const file = useMemo(() => ({ data: pdf }), [pdf]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry.contentRect.width) - PAGE_MARGIN),
    );
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="h-full overflow-y-auto bg-line">
      <Document
        file={file}
        suspense={false}
        loading={<Loading label="Opening PDF" />}
        onLoadSuccess={({ numPages }) => setPageCount(numPages)}
        error={<Notice>The PDF could not be shown.</Notice>}
        className="flex flex-col items-center gap-4 py-4"
      >
        {width &&
          Array.from({ length: pageCount }, (_, index) => (
            <Page
              key={index}
              pageNumber={index + 1}
              width={width}
              className="shadow"
            />
          ))}
      </Document>
    </div>
  );
}
