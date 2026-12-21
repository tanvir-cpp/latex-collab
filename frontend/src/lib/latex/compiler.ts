import type { BusyTexRunner } from "texlyre-busytex";
import { api } from "@/lib/api";
import type { CompileBundle } from "@/types";
import { parseLog, type CompileProblem } from "./log-parser";

const ENGINE_PATH = "/core/busytex";
const TIMEOUT = 60_000;

export interface CompileResult {
  pdf: Uint8Array<ArrayBuffer> | null;
  problems: CompileProblem[];
  log: string;
}

export type DownloadListener = (percent: number) => void;

export class CompileError extends Error {}

export class LatexCompiler {
  private runner: BusyTexRunner | null = null;
  private lastActivity = 0;

  async compile(
    bundle: CompileBundle,
    onDownload: DownloadListener,
  ): Promise<CompileResult> {
    const main = bundle.files.find((file) => file.path === bundle.mainFile);
    if (!main) {
      throw new CompileError("The main file is missing from this project.");
    }
    const [assets, runner] = await Promise.all([
      loadAssets(bundle),
      this.prepare(onDownload),
    ]);
    const { PdfLatex } = await import("texlyre-busytex");
    const result = await this.withTimeout(
      new PdfLatex(runner).compile({
        input: main.content,
        mainTexPath: main.path,
        additionalFiles: [
          ...bundle.files.filter((file) => file !== main),
          ...assets,
        ],
      }),
    );
    const log = result.logs.at(-1)?.log || result.log;
    return {
      pdf: result.success && result.pdf ? new Uint8Array(result.pdf) : null,
      problems: parseLog(log),
      log,
    };
  }

  stop() {
    this.runner?.terminate();
    this.runner = null;
  }

  private async prepare(onDownload: DownloadListener) {
    if (this.runner) {
      return this.runner;
    }
    await requireEngineFiles();
    const { BusyTexRunner } = await import("texlyre-busytex");
    const runner = new BusyTexRunner({
      busytexBasePath: ENGINE_PATH,
      preloadDataPackages: [`${ENGINE_PATH}/texlive-basic.js`],
      catalogDataPackages: [
        `${ENGINE_PATH}/texlive-recommended.js`,
        `${ENGINE_PATH}/texlive-extra.js`,
      ],
      onDownloadProgress: ({ percent }) => {
        this.lastActivity = Date.now();
        onDownload(Math.round(percent));
      },
    });
    await runner.initialize();
    this.runner = runner;
    return runner;
  }

  private async withTimeout<T>(work: Promise<T>) {
    this.lastActivity = Date.now();
    let timer: ReturnType<typeof setInterval> | undefined;
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setInterval(() => {
        if (Date.now() - this.lastActivity > TIMEOUT) {
          this.stop();
          reject(
            new CompileError(
              "Compiling took longer than a minute, so it was stopped. Look for a command that repeats forever.",
            ),
          );
        }
      }, 1000);
    });
    try {
      return await Promise.race([work, timeout]);
    } finally {
      clearInterval(timer);
    }
  }
}

async function requireEngineFiles() {
  const response = await fetch(`${ENGINE_PATH}/busytex.js`, { method: "HEAD" });
  if (!response.ok) {
    throw new CompileError(
      "The LaTeX compiler files are missing on the server. Run “pnpm latex:download” in the frontend folder.",
    );
  }
}

function loadAssets({ assets }: CompileBundle) {
  return Promise.all(
    assets.map(async ({ path, url }) => ({
      path,
      content: await api.bytes(url),
    })),
  );
}
