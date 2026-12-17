import argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { fail, fields } from './errors.js';

export const HASH_OPTIONS = Object.freeze({
  type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1,
});
const publicUser = user => ({ id: user.id, username: user.username });

function credentials(body, registering) {
  fields(body, registering ? ['username', 'password', 'passwordConfirm'] : ['username', 'password']);
  if (typeof body.username !== 'string' || !/^[a-zA-Z0-9_]{4,20}$/.test(body.username)) {
    fail(400, 'VALIDATION_ERROR', '아이디는 영문, 숫자, 밑줄 4~20자로 입력해 주세요.');
  }
  if (typeof body.password !== 'string' || !body.password.isWellFormed() ||
      [...body.password].length < 15 || [...body.password].length > 128) {
    fail(400, 'VALIDATION_ERROR', '비밀번호는 15~128자로 입력해 주세요.');
  }
  if (registering && body.password !== body.passwordConfirm) {
    fail(400, 'VALIDATION_ERROR', '비밀번호 확인이 일치하지 않습니다.');
  }
}

export async function createAuthService(db, now = Date.now) {
  // A nonexistent account still performs one password verification. No delay/lockout policy.
  const dummyHash = await argon2.hash(randomBytes(32), HASH_OPTIONS);
  return {
    async register(body) {
      credentials(body, true);
      const hash = await argon2.hash(body.password, HASH_OPTIONS);
      try {
        const result = db.prepare('INSERT INTO users(username,password_hash,created_at) VALUES (?,?,?)')
          .run(body.username, hash, now());
        return { id: Number(result.lastInsertRowid), username: body.username };
      } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') fail(409, 'USERNAME_TAKEN', '이미 사용 중인 아이디입니다.');
        throw error;
      }
    },
    async login(body) {
      credentials(body, false);
      const user = db.prepare('SELECT id,username,password_hash FROM users WHERE username=?').get(body.username);
      const matches = await argon2.verify(user?.password_hash ?? dummyHash, body.password);
      if (!user || !matches) fail(401, 'INVALID_CREDENTIALS', '아이디 또는 비밀번호가 올바르지 않습니다.');
      return publicUser(user);
    },
    me(userId) {
      const user = db.prepare('SELECT id,username FROM users WHERE id=?').get(userId);
      if (!user) fail(401, 'UNAUTHENTICATED', '로그인이 필요합니다.');
      return publicUser(user);
    },
  };
}
