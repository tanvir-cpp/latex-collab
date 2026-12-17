import { safeNextPath } from "./navigation";

describe("safeNextPath", () => {
  it("keeps paths inside the app", () => {
    expect(safeNextPath("/projects/1?panel=chat")).toBe(
      "/projects/1?panel=chat",
    );
  });

  it("ignores links to other websites", () => {
    expect(safeNextPath("https://evil.example")).toBe("/projects");
    expect(safeNextPath("//evil.example")).toBe("/projects");
    expect(safeNextPath("/\\evil.example")).toBe("/projects");
    expect(safeNextPath(null)).toBe("/projects");
  });
});
