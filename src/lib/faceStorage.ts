// ───────────────────────────────────────────────────────────
// Aqua Slash — Face Biometrics & Registration Storage
// Client-side face profile enrollment, 128-d descriptor extraction,
// and live upload to Aqua Slash Swim Check (Google Drive + Sheets)
// ───────────────────────────────────────────────────────────

export interface FaceRegistration {
  studentId: string;
  studentName: string;
  email: string;
  mobile: string;
  photoDataUrl: string; // Base64 JPEG/PNG captured from front camera
  faceDescriptor?: number[]; // 128-d face-api descriptor for Swim Check recognition
  faceUrl?: string; // Google Drive URL returned by Swim Check backend
  syncedToSwimCheck?: boolean;
  lastSyncError?: string;
  registeredAt: string;
}

const FACE_REGISTRY_KEY = 'aquaslash-face-registry-v1';
export const CENTRAL_ATTENDANCE_URL = 'https://dronadulasatish3-arch.github.io/aqua-slash-attendance/';
export const CENTRAL_ATTENDANCE_API = 'https://script.google.com/macros/s/AKfycbwexwYWfDzvDUE47dUALCy9m9w3Eu-OwyjWg34e7t5tFJlVt2NPH7UY1lWco8lH3eWLEA/exec';
const FACE_API_CDN = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/dist/face-api.js';
const FACE_MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model';

type FaceApiGlobal = {
  nets: {
    tinyFaceDetector: { loadFromUri: (url: string) => Promise<void> };
    faceLandmark68Net: { loadFromUri: (url: string) => Promise<void> };
    faceRecognitionNet: { loadFromUri: (url: string) => Promise<void> };
  };
  TinyFaceDetectorOptions: new (opts: { inputSize: number; scoreThreshold: number }) => unknown;
  detectSingleFace: (input: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement, options: unknown) => {
    withFaceLandmarks: () => {
      withFaceDescriptor: () => Promise<{ descriptor: Float32Array } | undefined>;
    };
  };
};

let modelsLoadPromise: Promise<boolean> | null = null;

function ensureFaceApiScript(): Promise<FaceApiGlobal | null> {
  const win = window as unknown as { faceapi?: FaceApiGlobal };
  if (win.faceapi) return Promise.resolve(win.faceapi);

  return new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${FACE_API_CDN}"]`);
    if (existing) {
      const check = window.setInterval(() => {
        if (win.faceapi) {
          window.clearInterval(check);
          resolve(win.faceapi);
        }
      }, 150);
      window.setTimeout(() => {
        window.clearInterval(check);
        resolve(win.faceapi || null);
      }, 8000);
      return;
    }

    const script = document.createElement('script');
    script.src = FACE_API_CDN;
    script.async = true;
    script.onload = () => resolve(win.faceapi || null);
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });
}

export async function loadFaceApiModels(): Promise<boolean> {
  if (modelsLoadPromise) return modelsLoadPromise;
  modelsLoadPromise = (async () => {
    try {
      const faceapi = await ensureFaceApiScript();
      if (!faceapi) return false;
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(FACE_MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(FACE_MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(FACE_MODEL_URL),
      ]);
      return true;
    } catch (e) {
      console.warn('Failed to load face-api models:', e);
      modelsLoadPromise = null;
      return false;
    }
  })();
  return modelsLoadPromise;
}

export async function extractFaceDescriptor(
  input: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement
): Promise<{ descriptor: number[] | null; modelsReady: boolean }> {
  const ready = await loadFaceApiModels();
  if (!ready) return { descriptor: null, modelsReady: false };

  const faceapi = (window as unknown as { faceapi?: FaceApiGlobal }).faceapi;
  if (!faceapi) return { descriptor: null, modelsReady: false };

  try {
    const detection = await faceapi
      .detectSingleFace(input, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.45 }))
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (!detection || !detection.descriptor) {
      return { descriptor: null, modelsReady: true };
    }
    const rounded = Array.from(detection.descriptor).map((n) => Number(Number(n).toFixed(6)));
    return { descriptor: rounded, modelsReady: true };
  } catch (e) {
    console.warn('Face descriptor extraction failed:', e);
    return { descriptor: null, modelsReady: true };
  }
}

export async function syncFaceToSwimCheck(reg: FaceRegistration): Promise<{
  success: boolean;
  faceUrl?: string;
  message: string;
}> {
  const phoneOrId = (reg.mobile || reg.studentId || '').trim();
  const cleanEmail = (reg.email || '').trim().toLowerCase();
  const desc = reg.faceDescriptor && reg.faceDescriptor.length === 128 ? reg.faceDescriptor : null;

  const payload = {
    action: 'register',
    fullName: (reg.studentName || 'Swimmer').trim(),
    phone: phoneOrId,
    email: cleanEmail,
    jobTitle: 'Student',
    isStudent: true,
    communityId: 'COM-SOBHA',
    photoBase64: reg.photoDataUrl,
    faceDescriptor: desc,
    descriptor: desc,
  };

  try {
    const res = await fetch(CENTRAL_ATTENDANCE_API, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
    });
    const data = (await res.json()) as {
      success?: boolean;
      message?: string;
      faceUrl?: string;
    };

    if (data.success) {
      return {
        success: true,
        faceUrl: data.faceUrl || '',
        message: data.message || 'Registered in Aqua Slash Swim Check & Google Drive!',
      };
    }

    // If user is already registered in Swim Check, update their face photo + 128-d template
    if (
      data.message &&
      data.message.toLowerCase().includes('already')
    ) {
      const updRes = await fetch(CENTRAL_ATTENDANCE_API, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'updateFace',
          fullName: (reg.studentName || 'Swimmer').trim(),
          phone: phoneOrId,
          email: cleanEmail,
          communityId: 'COM-SOBHA',
          photoBase64: reg.photoDataUrl,
          faceDescriptor: desc,
          descriptor: desc,
        }),
        redirect: 'follow',
      });
      const updData = (await updRes.json()) as { success?: boolean; message?: string; faceUrl?: string };
      if (updData.success) {
        return {
          success: true,
          faceUrl: updData.faceUrl || data.faceUrl || '',
          message: updData.message || 'Face ID updated in Aqua Slash Attendance!',
        };
      }
    }

    return {
      success: false,
      message: data.message || 'Swim Check registration returned an error.',
    };
  } catch (e) {
    console.warn('Swim Check sync error:', e);
    return {
      success: false,
      message: 'Saved locally, but could not reach Swim Check server. Check internet and tap Retry Sync.',
    };
  }
}

export function getAllRegisteredFaces(): FaceRegistration[] {
  try {
    const raw = localStorage.getItem(FACE_REGISTRY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.warn('Failed to read face registry:', e);
  }
  return [];
}

export function getRegisteredFace(studentId: string): FaceRegistration | null {
  if (!studentId) return null;
  const clean = studentId.trim().toUpperCase();
  const all = getAllRegisteredFaces();
  return all.find((f) => f.studentId.toUpperCase() === clean) || null;
}

export function saveRegisteredFace(reg: FaceRegistration): void {
  const all = getAllRegisteredFaces().filter(
    (f) => f.studentId.toUpperCase() !== reg.studentId.trim().toUpperCase()
  );
  all.unshift(reg);
  try {
    localStorage.setItem(FACE_REGISTRY_KEY, JSON.stringify(all.slice(0, 20)));
    localStorage.setItem(`aquaslash-face-data-v1:${reg.studentId.trim().toUpperCase()}`, reg.photoDataUrl);
    // Notify window listeners
    window.dispatchEvent(new CustomEvent('aquaslash-face-registered', { detail: reg.studentId }));
  } catch (e) {
    console.warn('Failed to save face registration:', e);
  }
}

export function deleteRegisteredFace(studentId: string): void {
  const clean = studentId.trim().toUpperCase();
  const all = getAllRegisteredFaces().filter((f) => f.studentId.toUpperCase() !== clean);
  try {
    localStorage.setItem(FACE_REGISTRY_KEY, JSON.stringify(all));
    localStorage.removeItem(`aquaslash-face-data-v1:${clean}`);
    window.dispatchEvent(new CustomEvent('aquaslash-face-deleted', { detail: clean }));
  } catch (e) {
    console.warn('Failed to delete face registration:', e);
  }
}

/**
 * Generates direct pre-filled registration link for central Aqua Slash Attendance
 */
export function getCentralAttendanceRegisterUrl(student: {
  studentName?: string;
  studentId?: string;
  mobile?: string;
  email?: string;
}): string {
  const params = new URLSearchParams();
  if (student.studentName) params.set('name', student.studentName);
  if (student.studentId) params.set('id', student.studentId);
  if (student.mobile) params.set('phone', student.mobile);
  if (student.email) params.set('email', student.email);
  return `${CENTRAL_ATTENDANCE_URL}#register?${params.toString()}`;
}
