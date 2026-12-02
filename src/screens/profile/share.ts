/** 名刺のURLを共有する。スマホは共有シート、それ以外はコピー。コピーしたら true */
export async function shareUrl(path: string, title: string): Promise<boolean> {
  const url = `${window.location.origin}${path}`;
  try {
    if (navigator.share) {
      await navigator.share({ title, url });
      return false;
    }
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}
