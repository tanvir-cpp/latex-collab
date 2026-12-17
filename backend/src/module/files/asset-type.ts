export interface AssetType {
  extension: string;
  mimeType: string;
}

const ASSET_TYPES = [
  { extension: 'png', mimeType: 'image/png', signature: '89504e470d0a1a0a' },
  { extension: 'jpg', mimeType: 'image/jpeg', signature: 'ffd8ff' },
  { extension: 'pdf', mimeType: 'application/pdf', signature: '255044462d' },
];

export function detectAssetType(content: Buffer): AssetType | undefined {
  const start = content.subarray(0, 8).toString('hex');
  return ASSET_TYPES.find(({ signature }) => start.startsWith(signature));
}

export function mimeTypeOf(extension: string) {
  return ASSET_TYPES.find((type) => type.extension === extension)?.mimeType;
}
