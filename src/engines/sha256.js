export async function sha256Hex(data){
  const bytes=data instanceof Uint8Array?data:new Uint8Array(data)
  if(!globalThis.crypto?.subtle)throw new Error('Web Crypto is required to calculate a SHA-256 digest.')
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  return [...new Uint8Array(hash)].map(byte=>byte.toString(16).padStart(2,'0')).join('')
}
