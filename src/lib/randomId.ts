// 무작위 문자열 만들기. crypto.getRandomValues는 http 주소에서도 동작한다.

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

/** 요청 번호 (같은 요청을 다시 보낼 때 서버가 알아보는 용도) */
export function newRequestId(): string {
  return Array.from(randomBytes(16), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** 학생 기기 토큰: 영문, 숫자, -, _ 로 된 32글자 */
export function newDeviceToken(): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  return Array.from(randomBytes(32), (b) => alphabet[b % 64]).join('');
}
