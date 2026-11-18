import { one } from './query.js';

export class UserModel {
  constructor(db) { this.db = db; }
  findByEmail(email) { return one(this.db, 'SELECT id,full_name,email,password_hash FROM users WHERE lower(email)=lower($1)', [email]); }
  findById(id) { return one(this.db, 'SELECT id,password_hash FROM users WHERE id=$1', [id]); }
  profile(id) { return one(this.db, 'SELECT id,full_name,email,created_at FROM users WHERE id=$1', [id]); }
  create(name, email, hash) {
    return one(this.db, 'INSERT INTO users(full_name,email,password_hash) VALUES ($1,$2,$3) RETURNING id,full_name,email,created_at', [name, email.toLowerCase(), hash]);
  }
  updateProfile(id, name, email) {
    return one(this.db, 'UPDATE users SET full_name=COALESCE($2,full_name),email=COALESCE($3,email) WHERE id=$1 RETURNING id,full_name,email,created_at', [id, name, email?.toLowerCase()]);
  }
  updatePassword(id, hash) { return one(this.db, 'UPDATE users SET password_hash=$2 WHERE id=$1 RETURNING id', [id, hash]); }
}
