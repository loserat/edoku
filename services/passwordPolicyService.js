// Nur neue oder ausdrücklich geänderte Passwörter prüfen. Bestehende Hashes bleiben gültig.
const PASSWORD_MIN_LENGTH = 12;
const PASSWORD_MAX_LENGTH = 256;
const TRIVIAL_PASSWORDS = new Set([
  'passwordpassword', 'passwortpasswort', '123456789012345',
  'passwordpasswordpassword', 'passwortpasswortpasswort',
  '1234567890123456', '123456789123456789', 'qwertyqwertyqwerty',
  'qwertzqwertzqwertz', 'adminadminadmin', 'administrator123',
  '111111111111111', '000000000000000'
]);

function validateNewPassword(value, security = {}) {
  const password = String(value || "");
  const strong = security?.strongPasswords === true;
  const minimum = strong ? (security.minPasswordLength === undefined ? 15 : security.minPasswordLength) : PASSWORD_MIN_LENGTH;
  if (strong && (!Number.isSafeInteger(minimum) || minimum < 15 || minimum > 64)) {
    throw Object.assign(new Error('Die Mindestlänge für starke Passwörter muss zwischen 15 und 64 Zeichen liegen.'), { status: 400 });
  }
  // Keep the original disabled-mode contract. Strong mode counts Unicode code
  // points without normalization, trimming, composition rules or truncation.
  let length = password.length;
  if (strong) {
    length = 0;
    for (const point of password) { length++; if (length > PASSWORD_MAX_LENGTH) break; }
  }
  if (!password.trim() || length < minimum) {
    throw Object.assign(new Error(`Das Passwort muss mindestens ${minimum} Zeichen enthalten und darf nicht nur aus Leerzeichen bestehen.`), { status: 400 });
  }
  if (length > PASSWORD_MAX_LENGTH) {
    throw Object.assign(new Error(`Das Passwort darf höchstens ${PASSWORD_MAX_LENGTH} Zeichen enthalten.`), { status: 400 });
  }
  if (strong && TRIVIAL_PASSWORDS.has(password.toLowerCase())) {
    throw Object.assign(new Error('Dieses vollständige Passwort ist leicht zu erraten. Bitte wähle ein anderes langes Passwort oder eine Passphrase.'), { status: 400 });
  }
  return password;
}

module.exports = { PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH, validateNewPassword };
