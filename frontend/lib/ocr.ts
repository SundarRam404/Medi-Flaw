// Reads text from a photo in the browser (nothing is uploaded). Tesseract is loaded only when needed.
declare global { interface Window { Tesseract: any } }

export function loadOCR(): Promise<any> {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
    s.onload = () => res(window.Tesseract);
    s.onerror = () => rej(new Error("Could not load the photo reader. Check the internet connection."));
    document.body.appendChild(s);
  });
}

const SKIP = /^(MFG|MFD|EXP|EXPIRY|MRP|RS|INR|USP|IP|BP|TABLETS?|CAPSULES?|MG|ML|GM|LIC|DL|NO|BATCH|LOT|DATE)$/;

// Finds likely batch numbers in text read from a medicine strip.
export function batchCandidates(text: string): string[] {
  const t = (text || "").toUpperCase().replace(/[|]/g, "I");
  const out: string[] = [];
  const add = (x: string) => {
    const v = x.replace(/[^A-Z0-9\-]/g, "").replace(/^-+|-+$/g, "");
    if (v.length >= 3 && v.length <= 16 && /\d/.test(v) && !SKIP.test(v) && !out.includes(v)) out.push(v);
  };
  const labelled = /(?:B\.?\s*NO|BATCH\s*(?:NO|NUMBER)?|LOT\s*(?:NO)?|B\.?\s*N)\s*[.:\-]?\s*([A-Z0-9][A-Z0-9\-]{2,15})/g;
  let m: RegExpExecArray | null;
  while ((m = labelled.exec(t))) add(m[1]);
  const loose = /\b(?=[A-Z0-9\-]*\d)(?=[A-Z0-9\-]*[A-Z])[A-Z0-9\-]{4,14}\b/g;
  while ((m = loose.exec(t)) && out.length < 6) add(m[0]);
  return out.slice(0, 6);
}

// Phone photos are huge (4000px+). Shrink them first so reading is fast and does not crash phones.
export async function shrink(file: File, max = 1800): Promise<Blob> {
  try {
    const img = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(img.width, img.height));
    if (k === 1) return file;
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((res) => c.toBlob((b) => res(b || file), "image/jpeg", 0.92));
  } catch { return file; }
}

// Stops a slow read instead of spinning forever.
export function inTime<T>(p: Promise<T>, secs = 60): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error("Reading took too long. Try a closer, clearer photo, or type the batch number.")), secs * 1000))]);
}
