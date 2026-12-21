"use client";

import { useState } from "react";
import useSWR from "swr";
import { Loading } from "@/components/ui/Loading";
import { Notice } from "@/components/ui/Notice";
import { SelectField } from "@/components/ui/SelectField";
import { api, errorMessage } from "@/lib/api";
import type { VersionDetail } from "@/types";

interface VersionPreviewProps {
  base: string;
  versionId: string;
}

export function VersionPreview({ base, versionId }: VersionPreviewProps) {
  const { data, error } = useSWR(
    `${base}/${versionId}`,
    api.get<VersionDetail>,
  );
  const [chosenPath, setChosenPath] = useState<string>();

  if (error) {
    return (
      <div className="p-3">
        <Notice>{errorMessage(error)}</Notice>
      </div>
    );
  }
  if (!data) {
    return <Loading label="Loading version" />;
  }

  const textFiles = data.files.filter((file) => file.kind === "text");
  const file =
    textFiles.find((candidate) => candidate.path === chosenPath) ??
    textFiles.find((candidate) => candidate.path === data.mainFile) ??
    textFiles[0];

  return (
    <div className="flex flex-col gap-2 border-t border-line bg-canvas p-3">
      <SelectField
        label="File in this version"
        value={file?.path}
        onChange={(event) => setChosenPath(event.target.value)}
      >
        {textFiles.map((candidate) => (
          <option key={candidate.path} value={candidate.path}>
            {candidate.path}
          </option>
        ))}
      </SelectField>
      <pre className="max-h-56 overflow-auto rounded border border-line bg-surface p-2 font-mono text-xs">
        {file?.content || "This file is empty."}
      </pre>
    </div>
  );
}
