const BENGALI_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export function bengaliToEnglishDigits(input: string): string {
  return input.replace(/[০-৯]/g, (d) => BENGALI_DIGITS[d] ?? d);
}

/**
 * Normalizes any phone input to strictly English digits, stripping non-digits
 * and capping strictly at 11 digits. Handles pasted +8801XXXXXXXXX gracefully.
 */
export function normalizePhoneInput(raw: string): string {
  let digits = bengaliToEnglishDigits(raw).replace(/\D/g, '');
  if (digits.length > 11 && digits.startsWith('8801')) {
    digits = digits.slice(2);
  }
  return digits.slice(0, 11);
}

export function normalizeDigitsOnly(raw: string): string {
  return bengaliToEnglishDigits(raw).replace(/\D/g, '');
}

const KNOWN_DUMMY_PHONES = new Set([
  '01234567890',
  '01987654321',
  '01312345678',
  '01412345678',
  '01512345678',
  '01612345678',
  '01712345678',
  '01812345678',
  '01912345678',
  '01711223344',
  '01811223344',
  '01911223344',
  '01701010101',
]);

export function isFakePhonePattern(phone: string): boolean {
  if (!phone) return true;
  if (KNOWN_DUMMY_PHONES.has(phone)) return true;
  // 7 or more identical consecutive digits (e.g. 01700000000, 01711111111, 01888888888)
  if (/(\d)\1{6,}/.test(phone)) return true;
  // Check repeating 2-digit pair across the last 8 digits (e.g. 01712121212)
  const tail = phone.slice(3);
  if (/^(\d{2})\1{3}$/.test(tail)) return true;
  return false;
}

export function validateBangladeshPhone(phone: string): { valid: boolean; error?: string } {
  if (!phone) {
    return { valid: false, error: 'মোবাইল নম্বর লিখুন' };
  }
  if (!/^\d+$/.test(phone)) {
    return { valid: false, error: 'মোবাইল নম্বরে শুধুমাত্র ইংরেজি সংখ্যা (0-9) ব্যবহার করুন' };
  }
  if (phone.length < 11) {
    return { valid: false, error: `মোবাইল নম্বর অবশ্যই ১১ ডিজিটের হতে হবে (আপনি ${phone.length} ডিজিট লিখেছেন)` };
  }
  if (phone.length > 11) {
    return { valid: false, error: 'মোবাইল নম্বর ১১ ডিজিটের বেশি হতে পারবে না' };
  }
  if (!/^01[3-9]\d{8}$/.test(phone)) {
    return { valid: false, error: 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (013 থেকে 019 দিয়ে শুরু হতে হবে)' };
  }
  if (isFakePhonePattern(phone)) {
    return { valid: false, error: 'সঠিক ও সচল মোবাইল নম্বর দিন (ডামি বা ফেইক নম্বর গ্রহণযোগ্য নয়)' };
  }
  return { valid: true };
}

export function validateCustomerName(name: string): { valid: boolean; error?: string } {
  const trimmed = name.trim();
  if (trimmed.length < 3) {
    return { valid: false, error: 'সঠিক পূর্ণ নাম লিখুন (কমপক্ষে ৩ অক্ষর)' };
  }
  if (trimmed.length > 100) {
    return { valid: false, error: 'নাম ১০০ অক্ষরের মধ্যে হতে হবে' };
  }
  const letters = trimmed.match(/[\u0980-\u09FFA-Za-z]/g) || [];
  if (letters.length < 2) {
    return { valid: false, error: 'নামে সঠিক অক্ষর ব্যবহার করুন' };
  }
  if (/(.)\1{4,}/.test(trimmed.toLowerCase())) {
    return { valid: false, error: 'দয়া করে আপনার সঠিক নাম লিখুন' };
  }
  const lower = trimmed.toLowerCase();
  if (['test', 'fake', 'asdf', 'qwer', 'demo', 'abc', 'xyz', 'none', 'null'].includes(lower)) {
    return { valid: false, error: 'দয়া করে আপনার আসল নাম লিখুন' };
  }
  return { valid: true };
}

export function validateCustomerAddress(address: string): { valid: boolean; error?: string } {
  const trimmed = address.trim();
  if (trimmed.length < 10) {
    return { valid: false, error: 'বিস্তারিত সঠিক ঠিকানা লিখুন (কমপক্ষে ১০ অক্ষর: বাসা/গ্রাম, এলাকা, থানা ও জেলা)' };
  }
  if (trimmed.length > 500) {
    return { valid: false, error: 'ঠিকানা ৫০০ অক্ষরের মধ্যে হতে হবে' };
  }
  const letters = trimmed.match(/[\u0980-\u09FFA-Za-z]/g) || [];
  if (letters.length < 5) {
    return { valid: false, error: 'সঠিক ও পূর্ণাঙ্গ ডেলিভারি ঠিকানা লিখুন' };
  }
  if (/(.)\1{5,}/.test(trimmed.toLowerCase())) {
    return { valid: false, error: 'সঠিক ডেলিভারি ঠিকানা লিখুন' };
  }
  const strippedLower = trimmed.toLowerCase().replace(/[^a-z\u0980-\u09ff]/g, '');
  if (['testaddress', 'asdfasdf', 'qwertyuiop', 'fakeaddress', 'testorder'].includes(strippedLower)) {
    return { valid: false, error: 'দয়া করে আপনার আসল ডেলিভারি ঠিকানা লিখুন' };
  }
  return { valid: true };
}

export function validateBkashTrxId(trxId: string): { valid: boolean; error?: string } {
  const trimmed = trxId.trim().toUpperCase();
  if (!trimmed) {
    return { valid: false, error: 'বিকাশ TrxID দিন' };
  }
  if (!/^[A-Z0-9]{8,14}$/.test(trimmed)) {
    return { valid: false, error: 'সঠিক বিকাশ TrxID দিন (৮ থেকে ১৪ অক্ষরের ইংরেজি বর্ণ ও সংখ্যা)' };
  }
  if (/^(.)\1{5,}$/.test(trimmed)) {
    return { valid: false, error: 'সঠিক বিকাশ TrxID দিন' };
  }
  return { valid: true };
}
