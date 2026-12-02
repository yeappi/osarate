const g = globalThis as unknown as { __path: string; __search: string; __params: Record<string, string> };
export const usePathname = () => g.__path;
export const useSearchParams = () => new URLSearchParams(g.__search ?? "");
export const useParams = () => g.__params ?? {};
export const useRouter = () => ({ push() {}, replace() {}, back() {}, refresh() {}, prefetch() {} });
export const redirect = () => {};
export const notFound = () => {};
