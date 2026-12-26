export function getSafeAdminPath(value: string | null): string {
  if (!value || value.startsWith("//") || value.includes("\\")) {
    return "/admin";
  }

  if (/[\u0000-\u001f\u007f]/.test(value)) {
    return "/admin";
  }

  const pathname = value.split(/[?#]/, 1)[0];
  if (pathname !== "/admin" && !pathname.startsWith("/admin/")) {
    return "/admin";
  }

  return value;
}
