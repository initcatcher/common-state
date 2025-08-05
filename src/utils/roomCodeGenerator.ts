/**
 * 포토부스 룸을 위한 6자리 랜덤 코드 생성기
 * 형태: ABC123 (앞 3자리 알파벳 + 뒤 3자리 숫자)
 */

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const NUMBERS = '0123456789';

/**
 * 6자리 룸 코드 생성 (ABC123 형태)
 */
export const generateRoomCode = (): string => {
  let code = '';
  
  // 앞 3자리: 알파벳
  for (let i = 0; i < 3; i++) {
    code += LETTERS.charAt(Math.floor(Math.random() * LETTERS.length));
  }
  
  // 뒤 3자리: 숫자
  for (let i = 0; i < 3; i++) {
    code += NUMBERS.charAt(Math.floor(Math.random() * NUMBERS.length));
  }
  
  return code;
};

/**
 * 룸 코드 유효성 검사
 */
export const isValidRoomCode = (code: string): boolean => {
  if (!code || code.length !== 6) return false;
  
  const regex = /^[A-Z]{3}[0-9]{3}$/;
  return regex.test(code);
};

/**
 * 룸 코드 포맷팅 (소문자를 대문자로 변환)
 */
export const formatRoomCode = (code: string): string => {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
};