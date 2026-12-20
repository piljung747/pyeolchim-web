interface AllowedImageRule {
  maxSizeBytes: number;
  typeList: readonly string[];
  extensionList: readonly string[];
}

// 브라우저가 HEIC 의 MIME 을 비워 주는 경우가 있어서, MIME 이 비었을 때만 확장자로 판정한다
export function isAllowedImageFile(file: File, rule: AllowedImageRule): boolean {
  if (file.size > rule.maxSizeBytes) return false;
  if (file.type) return rule.typeList.includes(file.type);
  const name = file.name.toLowerCase();
  return rule.extensionList.some((extension) => name.endsWith(extension));
}
