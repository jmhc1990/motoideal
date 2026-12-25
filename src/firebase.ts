import { analyticsEnabled } from './environment'

// Configuración web de Firebase (proyecto motoideal). No es secreta: la seguridad la dan las reglas de Firestore.
const firebaseConfig = {
  apiKey: 'AIzaSyByWA-iHvRyLUmEBWEAVuAtvQpJsDo3S1w',
  authDomain: 'motoideal.firebaseapp.com',
  projectId: 'motoideal',
  storageBucket: 'motoideal.firebasestorage.app',
  messagingSenderId: '855350724933',
  appId: '1:855350724933:web:b8c5623f60b4698363162c',
}

function toFields(data: Record<string, string | number>): Record<string, unknown> {
  const fields: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(data)) {
    fields[key] = typeof value === 'number' ? { integerValue: String(Math.round(value)) } : { stringValue: value }
  }
  fields.createdAt = { timestampValue: new Date().toISOString() }
  return fields
}

export async function saveAnonymous(collection: 'tests' | 'votes' | 'reports' | 'events', data: Record<string, string | number>): Promise<boolean> {
  // Separación determinista: en pruebas no se escribe en producción.
  if (!analyticsEnabled) return false
  try {
    const response = await fetch(
      `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/${collection}?key=${firebaseConfig.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields: toFields(data) }),
      },
    )
    return response.ok
  } catch {
    // Sin conexión o reglas cerradas: la web sigue funcionando igual.
    return false
  }
}
