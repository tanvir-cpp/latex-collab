export class BundleTextFileDto {
  path: string;
  content: string;
}

export class BundleAssetDto {
  path: string;
  url: string;
}

export class CompileBundleDto {
  mainFile: string;
  files: BundleTextFileDto[];
  assets: BundleAssetDto[];
}
