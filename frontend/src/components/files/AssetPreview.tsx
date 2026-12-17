import Image from "next/image";
import type { ProjectFile } from "@/types";

export function AssetPreview({ file }: { file: ProjectFile }) {
  const url = `/api${file.assetUrl}`;
  if (file.path.toLowerCase().endsWith(".pdf")) {
    return <iframe src={url} title={file.path} className="h-full w-full" />;
  }
  return (
    <div className="h-full p-6">
      <div className="relative h-full">
        <Image
          src={url}
          alt={file.path}
          fill
          unoptimized
          className="object-contain"
        />
      </div>
    </div>
  );
}
