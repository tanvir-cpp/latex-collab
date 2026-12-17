import type { ProjectFile } from "@/types";
import { buildTree, fileName } from "./file-tree";

const file = (path: string): ProjectFile => ({
  id: path,
  path,
  kind: "text",
  assetUrl: null,
});

describe("file tree", () => {
  it("groups files into nested folders", () => {
    const tree = buildTree([
      file("main.tex"),
      file("parts/a/one.tex"),
      file("parts/two.tex"),
    ]);
    expect(tree.files.map(({ path }) => path)).toEqual(["main.tex"]);
    const [parts] = tree.folders;
    expect(parts.files.map(({ path }) => path)).toEqual(["parts/two.tex"]);
    expect(parts.folders[0].path).toBe("parts/a");
  });

  it("reads the name from a path", () => {
    expect(fileName("a/b/c.tex")).toBe("c.tex");
    expect(fileName("main.tex")).toBe("main.tex");
  });
});
