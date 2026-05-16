function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.trim().length < 20) {
    throw new Error("JWT_SECRET .env dosyasında tanımlı olmalı ve en az 20 karakter olmalı.");
  }

  return secret.trim();
}

module.exports = { getJwtSecret };